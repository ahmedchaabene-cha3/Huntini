import tempfile
import warnings
from datetime import timedelta
from io import StringIO
from pathlib import Path

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.core.paginator import UnorderedObjectListWarning
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User

from . import constants as c
from .models import AssetAccess, Dispute, Program, Report, Reward
from .scope import IN_SCOPE, INVALID, NOT_LISTED, OUT_OF_SCOPE, check_scope
from .services import ranked_leaderboard

PWD = "Un-mot-de-passe-solide-42"


class ScopeTests(TestCase):
    scope_in = ["app.club.example", "*.api.club.example"]
    scope_out = ["admin.club.example"]

    def test_verdicts(self):
        self.assertEqual(check_scope("app.club.example/login", self.scope_in, self.scope_out)[0], IN_SCOPE)
        self.assertEqual(check_scope("https://APP.club.example:8443/x", self.scope_in, self.scope_out)[0], IN_SCOPE)
        self.assertEqual(check_scope("v1.api.club.example", self.scope_in, self.scope_out)[0], IN_SCOPE)
        self.assertEqual(check_scope("api.club.example", self.scope_in, self.scope_out)[0], NOT_LISTED)
        self.assertEqual(check_scope("admin.club.example", self.scope_in, self.scope_out)[0], OUT_OF_SCOPE)
        self.assertEqual(check_scope("evil.example", self.scope_in, self.scope_out)[0], NOT_LISTED)
        self.assertEqual(check_scope("pas une url", self.scope_in, self.scope_out)[0], INVALID)

    def test_lookalike_domain_is_not_in_scope(self):
        # app.club.example.attacker.example ne doit pas etre accepte
        self.assertEqual(check_scope("app.club.example.attacker.example", self.scope_in, [])[0], NOT_LISTED)
        self.assertEqual(check_scope("https://app.club.example@evil.example/", self.scope_in, [])[0], NOT_LISTED)


class BaseAPITest(TestCase):
    def setUp(self):
        self.student = User.objects.create_user("nour_t", "nour@universite.example", PWD, role="student", email_verified=True)
        self.other = User.objects.create_user("sarra_h", "sarra@universite.example", PWD, role="student", email_verified=True)
        self.org = User.objects.create_user("club", "club@club.example", PWD, role="organization", display_name="Club")
        self.org2 = User.objects.create_user("startlab", "s@startlab.example", PWD, role="organization", display_name="StartLab")
        self.admin = User.objects.create_user("admin", "admin@huntini.example", PWD, role="admin")
        self.program = Program.objects.create(
            owner=self.org, name="Portail du club", description="d", scope_in="app.club.example",
            scope_out="admin.club.example", status=c.PROGRAM_PUBLISHED,
        )
        self.client = APIClient()

    def as_user(self, user):
        self.client.force_authenticate(user)
        return self.client

    def submit(self, user=None, target="app.club.example/login", **extra):
        data = {
            "title": "Injection SQL sur la recherche", "target_url": target, "owasp": "A03",
            "severity_estimated": "critical", "steps": "1. Ouvrir la page\n2. Injecter une apostrophe\n3. Observer",
            "accept_rules": True, **extra,
        }
        return self.as_user(user or self.student).post(f"/api/programs/{self.program.slug}/reports/", data, format="multipart")


class ReportSubmissionTests(BaseAPITest):
    def test_in_scope_report_is_created(self):
        r = self.submit()
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["status"], c.STATUS_NEW)

    def test_out_of_scope_report_is_rejected_server_side(self):
        r = self.submit(target="admin.club.example")
        self.assertEqual(r.status_code, 400)
        self.assertIn("target_url", r.data["errors"])
        r = self.submit(target="autre-site.example")
        self.assertEqual(r.status_code, 400)

    def test_unverified_student_cannot_submit(self):
        self.student.email_verified = False
        self.student.save()
        self.assertEqual(self.submit().status_code, 403)

    def test_organization_cannot_submit(self):
        self.assertEqual(self.submit(user=self.org).status_code, 403)

    def test_fake_png_is_rejected(self):
        fake = SimpleUploadedFile("preuve.png", b"<script>alert(1)</script>", content_type="image/png")
        r = self.submit(attachment=fake)
        self.assertEqual(r.status_code, 400)
        self.assertIn("attachment", r.data["errors"])

    def test_real_png_is_accepted_and_renamed(self):
        png = SimpleUploadedFile("ma preuve.png", b"\x89PNG\r\n\x1a\n" + b"0" * 64, content_type="image/png")
        r = self.submit(attachment=png)
        self.assertEqual(r.status_code, 201, r.data)
        report = Report.objects.get(pk=r.data["id"])
        self.assertEqual(report.attachment_name, "ma preuve.png")
        self.assertNotIn("preuve", report.attachment.name)


class WorkflowTests(BaseAPITest):
    def setUp(self):
        super().setUp()
        self.report_id = self.submit().data["id"]

    def transition(self, user, status, **extra):
        return self.as_user(user).post(f"/api/reports/{self.report_id}/transition/", {"status": status, **extra}, format="json")

    def test_full_workflow_and_points(self):
        self.assertEqual(self.transition(self.org, "review").status_code, 200)
        r = self.transition(self.org, "valid", severity="high")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["points"], 50)
        self.assertEqual(ranked_leaderboard()[0]["points"], 50)
        self.assertEqual(self.transition(self.org, "fixed").data["points"], 50)

    def test_invalid_transition_is_refused(self):
        r = self.transition(self.org, "valid", severity="high")  # Nouveau -> Valide interdit
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Report.objects.get(pk=self.report_id).points, 0)

    def test_validation_requires_severity(self):
        self.transition(self.org, "review")
        self.assertEqual(self.transition(self.org, "valid").status_code, 400)

    def test_student_cannot_validate_own_report(self):
        self.assertEqual(self.transition(self.student, "review").status_code, 403)

    def test_other_org_cannot_see_or_qualify_report(self):
        self.assertEqual(self.as_user(self.org2).get(f"/api/reports/{self.report_id}/").status_code, 404)
        self.assertEqual(self.transition(self.org2, "review").status_code, 404)

    def test_other_student_cannot_read_report(self):
        self.assertEqual(self.as_user(self.other).get(f"/api/reports/{self.report_id}/").status_code, 404)

    def test_dispute_and_arbitration(self):
        self.transition(self.org, "review")
        self.transition(self.org, "duplicate")
        client = self.as_user(self.student)
        r = client.post(f"/api/reports/{self.report_id}/dispute/", {"reason": "Le rapport original concerne un autre domaine."}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        dispute = Dispute.objects.get()
        r = self.as_user(self.admin).post(f"/api/admin/disputes/{dispute.pk}/", {"decision": "overturned", "note": "Rapport distinct."}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(Report.objects.get(pk=self.report_id).status, c.STATUS_REVIEW)


class ProgramTests(BaseAPITest):
    def test_pending_programs_are_not_public(self):
        Program.objects.create(owner=self.org, name="Secret", description="d", scope_in="x.example", status=c.PROGRAM_PENDING)
        names = [p["name"] for p in self.client.get("/api/programs/").data]
        self.assertEqual(names, ["Portail du club"])
        self.assertEqual(self.client.get("/api/programs/secret/").status_code, 404)

    def test_org_submission_requires_authorization_and_admin_publishes(self):
        client = self.as_user(self.org)
        data = {"name": "API", "kind": "api", "description": "API REST", "scope_in": "api.club.example", "submit": "true"}
        self.assertEqual(client.post("/api/org/programs/", data, format="multipart").status_code, 400)
        pdf = SimpleUploadedFile("autorisation.pdf", b"%PDF-1.4 test", content_type="application/pdf")
        r = client.post("/api/org/programs/", {**data, "authorization": pdf}, format="multipart")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["status"], c.PROGRAM_PENDING)
        admin = self.as_user(self.admin)
        r = admin.post(f"/api/admin/programs/{r.data['id']}/", {"decision": "publish", "checks": {"authorization": True, "scope": True, "rules": True}}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["status"], c.PROGRAM_PUBLISHED)

    def test_published_program_goes_back_to_review_when_its_target_changes(self):
        url = f"/api/org/programs/{self.program.pk}/"
        changes = [
            {"scope_in": "app.club.example\nautre-site.example"}, {"scope_out": ""}, {"kind": "api"},
            {"rules": "Tout est permis"}, {"forbidden": "Rien"},
            {"access_notes": "Compte de test"}, {"authorization": SimpleUploadedFile("a.pdf", b"%PDF-1.4 x")},
        ]
        with tempfile.TemporaryDirectory() as media, self.settings(MEDIA_ROOT=media):
            for change in changes:
                with self.subTest(change=next(iter(change))):
                    Program.objects.filter(pk=self.program.pk).update(status=c.PROGRAM_PUBLISHED)
                    r = self.as_user(self.org).patch(url, change, format="multipart")
                    self.assertEqual((r.status_code, r.data["status"]), (200, c.PROGRAM_PENDING), r.data)
                    self.assertEqual(self.as_user(None).get(f"/api/programs/{self.program.slug}/").status_code, 404)

    def test_published_program_stays_online_for_other_changes(self):
        # Le formulaire renvoie tous les champs, avec des fins de ligne Windows.
        Program.objects.filter(pk=self.program.pk).update(access_notes="a\nb", rules="r1\nr2")
        r = self.as_user(self.org).patch(f"/api/org/programs/{self.program.pk}/", {
            "name": "Portail", "kind": "web", "description": "Nouveau texte", "scope_in": " APP.club.example\r\n",
            "scope_out": "admin.club.example", "access_notes": "a\r\nb", "rules": "r1\r\nr2\r\n", "remove_asset": "false",
            "reward_type": "certificate",
        }, format="multipart")
        self.assertEqual((r.status_code, r.data["status"]), (200, c.PROGRAM_PUBLISHED), r.data)

    def test_signed_authorization_cannot_be_erased(self):
        r = self.as_user(self.org).patch(f"/api/org/programs/{self.program.pk}/", {"authorization": None}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("authorization", r.data["errors"])

    def test_admin_cannot_publish_a_version_changed_since_it_was_opened(self):
        Program.objects.filter(pk=self.program.pk).update(status=c.PROGRAM_PENDING)
        url = f"/api/admin/programs/{self.program.pk}/"
        decision = {"decision": "publish", "checks": {"authorization": True, "scope": True, "rules": True}}
        opened = self.as_user(self.admin).get(url).json()["updated_at"]
        self.as_user(self.org).patch(f"/api/org/programs/{self.program.pk}/", {"rules": "Autre règle"}, format="json")
        r = self.as_user(self.admin).post(url, {**decision, "updated_at": opened}, format="json")
        self.assertEqual(r.status_code, 409, r.data)
        reread = self.client.get(url).json()["updated_at"]
        r = self.client.post(url, {**decision, "updated_at": reread}, format="json")
        self.assertEqual((r.status_code, r.data["status"]), (200, c.PROGRAM_PUBLISHED), r.data)

    def test_invalid_scope_domain_is_rejected(self):
        r = self.as_user(self.org).post("/api/org/programs/", {"name": "X", "description": "d", "scope_in": "pas un domaine"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("scope_in", r.data["errors"])

    def test_student_cannot_access_admin_api(self):
        self.assertEqual(self.as_user(self.student).get("/api/admin/dashboard/").status_code, 403)


class PaginationTests(BaseAPITest):
    """Pagination optionnelle (?page=) des listes qui peuvent grandir."""

    def setUp(self):
        super().setUp()
        for i in range(13):
            Program.objects.create(owner=self.org2, name=f"Programme {i:02d}", description="d",
                                   scope_in=f"p{i}.example", status=c.PROGRAM_PUBLISHED)

    def test_programs_without_page_param_stay_a_plain_list(self):
        data = self.client.get("/api/programs/").data
        self.assertIsInstance(data, list)
        self.assertEqual(len(data), 14)

    def test_programs_are_paginated_on_demand(self):
        r = self.client.get("/api/programs/?page=2&page_size=5&order=name")
        self.assertEqual((r.data["count"], r.data["page"], r.data["pages"]), (14, 2, 3))
        # « Portail du club » est trie avant les « Programme NN » : la page 2 commence a l index 5.
        self.assertEqual(r.data["results"][0]["name"], "Programme 04")

    def test_default_order_is_stable_and_explicit(self):
        # Sans tri explicite, Django emet UnorderedObjectListWarning (pages incoherentes possibles).
        with warnings.catch_warnings():
            warnings.simplefilter("error", UnorderedObjectListWarning)
            first = self.client.get("/api/programs/?page=1&page_size=5").data["results"]
            self.client.get("/api/student/reports/", {"page": 1})
        self.assertEqual([p["name"] for p in first][:2], ["Programme 12", "Programme 11"])

    def test_default_order_is_most_recently_published_first(self):
        now = timezone.now()
        Program.objects.filter(name="Programme 03").update(published_at=now)
        Program.objects.filter(name="Programme 07").update(published_at=now - timedelta(days=1))
        names = [p["name"] for p in self.client.get("/api/programs/").data]
        self.assertEqual(names[:2], ["Programme 03", "Programme 07"])  # sans date : a la fin

    def test_out_of_range_page_returns_last_page(self):
        r = self.client.get("/api/programs/?page=99&page_size=5")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["page"], 3)
        self.assertEqual(len(r.data["results"]), 4)

    def test_reports_lists_are_paginated(self):
        for _ in range(3):
            self.submit()
        r = self.as_user(self.student).get("/api/student/reports/?page=1&page_size=2")
        self.assertEqual((r.data["count"], len(r.data["results"])), (3, 2))
        r = self.as_user(self.org).get("/api/org/reports/?page=2&page_size=2")
        self.assertEqual((r.data["count"], len(r.data["results"])), (3, 1))

    def test_leaderboard_page_and_my_page(self):
        report_id = self.submit().data["id"]
        org = self.as_user(self.org)
        org.post(f"/api/reports/{report_id}/transition/", {"status": "review"}, format="json")
        org.post(f"/api/reports/{report_id}/transition/", {"status": "valid", "severity": "high"}, format="json")
        r = self.as_user(self.student).get("/api/leaderboard/?page=1")
        self.assertEqual((r.data["count"], r.data["me"], r.data["my_page"]), (1, "nour_t", 1))
        self.assertEqual(r.data["results"][0]["points"], 50)

    def test_admin_users_are_paginated(self):
        r = self.as_user(self.admin).get("/api/admin/users/?page=1&role=student")
        self.assertEqual(r.data["count"], 2)
        self.assertIn("is_active", r.data["results"][0])


class AuthTests(TestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

    def csrf(self):
        self.client.get("/api/auth/csrf/")
        return self.client.cookies["csrftoken"].value

    def test_register_requires_university_email(self):
        token = self.csrf()
        data = {"role": "student", "username": "test_user", "email": "test@gmail.example", "password": PWD, "accept_rules": True}
        r = self.client.post("/api/auth/register/", data, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 400)
        self.assertIn("email", r.data["errors"])
        data["email"] = "test@universite.example"
        r = self.client.post("/api/auth/register/", data, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 201, r.data)
        self.assertFalse(r.data["user"]["email_verified"])

    def test_login_without_csrf_token_is_refused(self):
        User.objects.create_user("u", "u@universite.example", PWD)
        r = self.client.post("/api/auth/login/", {"email": "u@universite.example", "password": PWD}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_login_errors_do_not_reveal_accounts(self):
        User.objects.create_user("u", "u@universite.example", PWD)
        token = self.csrf()
        a = self.client.post("/api/auth/login/", {"email": "u@universite.example", "password": "mauvais"}, format="json", HTTP_X_CSRFTOKEN=token)
        b = self.client.post("/api/auth/login/", {"email": "personne@universite.example", "password": "mauvais"}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(a.status_code, b.status_code)
        self.assertEqual(a.data["detail"], b.data["detail"])

    def test_login_limit_ignores_forged_addresses(self):
        cache.clear()
        self.addCleanup(cache.clear)
        token = self.csrf()
        codes = [
            self.client.post("/api/auth/login/", {"email": "x@universite.example", "password": "faux"}, format="json",
                             HTTP_X_CSRFTOKEN=token, HTTP_X_FORWARDED_FOR=f"10.0.0.{i}").status_code
            for i in range(12)
        ]
        self.assertEqual((codes[0], codes[-1]), (400, 429))

    def test_email_verification_token(self):
        from accounts.views import make_verification_token
        u = User.objects.create_user("v", "v@universite.example", PWD)
        token = self.csrf()
        r = self.client.post("/api/auth/verify/", {"token": make_verification_token(u)}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 200)
        u.refresh_from_db()
        self.assertTrue(u.email_verified)
        r = self.client.post("/api/auth/verify/", {"token": 12}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/auth/verify/", {"token": "falsifie"}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 400)


class RewardTests(BaseAPITest):
    MONEY = {"reward_type": "money", "reward_critical": 1500, "reward_high": 800, "reward_medium": 300, "reward_low": 0}

    def setUp(self):
        super().setUp()
        Program.objects.filter(pk=self.program.pk).update(**self.MONEY)
        self.program.refresh_from_db()

    def validated(self, severity="high"):
        pk = self.submit().data["id"]
        self.as_user(self.org).post(f"/api/reports/{pk}/transition/", {"status": "review"}, format="json")
        r = self.client.post(f"/api/reports/{pk}/transition/", {"status": "valid", "severity": severity}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        return r.data

    def act(self, user, pk, action, note=""):
        return self.as_user(user).post(f"/api/reports/{pk}/reward/", {"action": action, "note": note}, format="json")

    def age(self, pk, days):
        Reward.objects.filter(report_id=pk).update(due_at=timezone.now() - timedelta(days=days))

    def test_offer_is_public_before_testing(self):
        r = APIClient().get(f"/api/programs/{self.program.slug}/")
        self.assertEqual(r.data["reward"]["type"], "money")
        self.assertEqual(r.data["reward"]["amounts"]["critical"], 1500)

    def test_full_cycle(self):
        report = self.validated()
        self.assertEqual((report["reward"]["status"], report["reward"]["amount"]), ("due", 800))
        pk = report["id"]
        self.assertEqual(self.act(self.org, pk, "pay").data["reward"]["status"], "paid")
        r = self.act(self.student, pk, "confirm")
        self.assertEqual(r.data["reward"]["status"], "received")
        self.assertEqual(r.data["permissions"]["reward_actions"], [])

    def test_amount_is_the_one_offered_when_the_report_was_sent(self):
        pk = self.submit().data["id"]
        Program.objects.filter(pk=self.program.pk).update(reward_high=200)
        self.as_user(self.org).post(f"/api/reports/{pk}/transition/", {"status": "review"}, format="json")
        r = self.client.post(f"/api/reports/{pk}/transition/", {"status": "valid", "severity": "high"}, format="json")
        self.assertEqual(r.data["reward"]["amount"], 800)

    def test_no_reward_for_zero_amount_refusal_or_unpaid_program(self):
        self.assertIsNone(self.validated("low")["reward"])
        pk = self.submit().data["id"]
        self.as_user(self.org).post(f"/api/reports/{pk}/transition/", {"status": "review"}, format="json")
        r = self.client.post(f"/api/reports/{pk}/transition/", {"status": "duplicate"}, format="json")
        self.assertIsNone(r.data["reward"])
        Program.objects.filter(pk=self.program.pk).update(reward_type="none")
        self.assertIsNone(self.validated("critical")["reward"])

    def test_each_role_has_its_own_actions(self):
        pk = self.validated()["id"]
        for user, action in [(self.student, "pay"), (self.admin, "pay"), (self.org, "confirm"), (self.student, "owed")]:
            self.assertEqual(self.act(user, pk, action).status_code, 403, action)
        for user in (self.other, self.org2):
            self.assertEqual(self.act(user, pk, "pay").status_code, 404)
        self.assertEqual(self.act(self.student, pk, "confirm").status_code, 400)  # pas encore versee
        self.assertEqual(self.act(self.org, pk, "inconnu").status_code, 400)

    def test_unpaid_reward_can_be_reported_after_the_delay_then_arbitrated(self):
        pk = self.validated()["id"]
        reason = "Aucune nouvelle de l'organisation depuis trois semaines."
        self.assertEqual(self.act(self.student, pk, "dispute", reason).status_code, 400)
        self.age(pk, 15)
        self.assertEqual(self.act(self.student, pk, "dispute", "court").status_code, 400)
        self.assertEqual(self.act(self.student, pk, "dispute", reason).data["reward"]["status"], "disputed")
        rows = self.as_user(self.admin).get("/api/admin/rewards/").data
        self.assertEqual([r["id"] for r in rows], [pk])
        self.assertEqual(self.act(self.org, pk, "pay").status_code, 400)
        self.assertEqual(self.act(self.admin, pk, "owed").status_code, 400)  # motif obligatoire
        self.assertEqual(self.act(self.admin, pk, "owed", "La somme reste due.").data["reward"]["status"], "due")
        self.act(self.org, pk, "pay")
        self.assertEqual(self.act(self.student, pk, "dispute", reason).data["reward"]["status"], "disputed")
        self.assertEqual(self.act(self.admin, pk, "settled", "Reçu signé fourni.").data["reward"]["status"], "received")

    def test_program_reward_validation(self):
        base = {"name": "Nouveau", "description": "d", "scope_in": "x.club.example"}
        self.as_user(self.org)
        for extra, field in [
            ({"reward_type": "money"}, "reward_critical"),
            ({"reward_type": "money", "reward_low": -5}, "reward_low"),
            ({"reward_type": "money", "reward_critical": 300, "reward_high": 500}, "reward_critical"),
            ({"reward_type": "money", "reward_critical": 150}, "reward_critical"),
            ({"reward_type": "money", "reward_critical": 2001}, "reward_critical"),
            ({"reward_type": "gift"}, "reward_details"),
            ({"reward_type": "bitcoin"}, "reward_type"),
        ]:
            r = self.client.post("/api/org/programs/", {**base, **extra}, format="json")
            self.assertEqual(r.status_code, 400, extra)
            self.assertIn(field, r.data["errors"])
        r = self.client.post("/api/org/programs/", {**base, "reward_type": "none", "reward_high": 90}, format="json")
        self.assertEqual(r.data["reward"]["amounts"]["high"], 0)

    def test_suggested_amounts_respect_the_limits(self):
        self.assertEqual(set(c.REWARD_SUGGESTED), set(User.OrgType.values))
        for amounts in c.REWARD_SUGGESTED.values():
            self.assertEqual(list(amounts), sorted(amounts, reverse=True))
            self.assertTrue(all(c.REWARD_MIN <= a <= c.REWARD_MAX for a in amounts))


class SeedRewardsTests(TestCase):
    def setUp(self):
        media = tempfile.TemporaryDirectory()
        self.addCleanup(media.cleanup)
        override = self.settings(MEDIA_ROOT=media.name)
        override.enable()
        self.addCleanup(override.disable)

    def test_rewards_are_added_without_erasing_anything(self):
        call_command("seed", stdout=StringIO())
        Reward.objects.all().delete()
        Program.objects.update(reward_type="none", reward_critical=0, reward_high=0, reward_medium=0, reward_low=0)
        Report.objects.update(reward_offer={})
        kept = Program.objects.get(name="Portail des clubs sportifs")
        Program.objects.filter(pk=kept.pk).update(reward_type="gift", reward_details="T-shirt")
        counts = (User.objects.count(), Program.objects.count(), Report.objects.count())
        call_command("seed", update=True, stdout=StringIO())
        self.assertEqual(counts, (User.objects.count(), Program.objects.count(), Report.objects.count()))
        kept.refresh_from_db()
        self.assertEqual(kept.reward_details, "T-shirt")
        self.assertEqual(Program.objects.get(name="API de réservation").reward_critical, 2000)
        n = Reward.objects.count()
        self.assertGreater(n, 5)
        call_command("seed", update=True, stdout=StringIO())  # relancable sans doublon
        self.assertEqual(Reward.objects.count(), n)


class AirlockTests(BaseAPITest):
    """Programmes embarques et IA : remise a sens unique d'un fichier ou d'un acces de test."""

    def setUp(self):
        super().setUp()
        media = tempfile.TemporaryDirectory()
        self.addCleanup(media.cleanup)
        override = self.settings(MEDIA_ROOT=media.name)
        override.enable()
        self.addCleanup(override.disable)

    def create(self, **extra):
        data = {
            "name": "Serrure connectée", "kind": "embedded", "description": "Firmware de test.",
            "scope_in": "Firmware serrure 2.1", "scope_out": "Serveur de mise à jour", "submit": "true",
            "authorization": SimpleUploadedFile("a.pdf", b"%PDF-1.4 x"), **extra,
        }
        return self.as_user(self.org).post("/api/org/programs/", data, format="multipart")

    def published(self, **extra):
        r = self.create(asset=SimpleUploadedFile("lock.bin", b"FIRMWARE"), access_notes="cle-secrete", **extra)
        self.assertEqual(r.status_code, 201, r.data)
        program = Program.objects.get(pk=r.data["id"])
        Program.objects.filter(pk=program.pk).update(status=c.PROGRAM_PUBLISHED)
        return program

    def accept(self, program, user=None):
        return self.as_user(user or self.student).post(f"/api/programs/{program.slug}/access/", {"accept": True}, format="json")

    def test_something_to_test_is_required(self):
        self.assertIn("asset", self.create().data["errors"])
        self.assertEqual(self.create(access_notes="Clé de test").status_code, 201)
        bad = self.create(asset=SimpleUploadedFile("lock.exe", b"MZ"))
        self.assertIn("asset", bad.data["errors"])

    def test_nothing_private_leaks_before_acceptance(self):
        program = self.published()
        for user in (None, self.student, self.org2):
            body = self.as_user(user).get(f"/api/programs/{program.slug}/").content.decode()
            for secret in ("cle-secrete", "lock.bin", program.asset_sha256):
                self.assertNotIn(secret, body)
        url = f"/api/programs/{program.slug}/file/"
        self.assertEqual(self.as_user(self.student).get(url).status_code, 403)
        self.assertEqual(self.as_user(self.org2).get(url).status_code, 404)
        self.assertIn(self.as_user(None).get(url).status_code, (401, 403))
        self.assertEqual(self.as_user(self.student).get(f"/api/programs/{program.slug}/access/").data,
                         {"granted": False, "revoked": False})

    def test_acceptance_gives_the_file_and_is_logged(self):
        program = self.published()
        r = self.accept(program)
        self.assertEqual((r.data["notes"], r.data["file"]["name"]), ("cle-secrete", "lock.bin"))
        f = self.client.get(f"/api/programs/{program.slug}/file/")
        self.assertEqual(b"".join(f.streaming_content), b"FIRMWARE")
        self.assertIn("attachment", f["Content-Disposition"])
        log = self.as_user(self.org).get(f"/api/org/programs/{program.pk}/access/").data
        self.assertEqual([(a["username"], a["downloads"]) for a in log], [("nour_t", 1)])
        self.assertEqual(self.as_user(self.org2).get(f"/api/org/programs/{program.pk}/access/").status_code, 404)

    def test_unverified_student_and_revoked_access_are_blocked(self):
        program = self.published()
        User.objects.filter(pk=self.other.pk).update(email_verified=False)
        self.other.refresh_from_db()
        self.assertEqual(self.accept(program, self.other).status_code, 403)
        self.accept(program)
        self.as_user(self.org).post(f"/api/org/programs/{program.pk}/access/", {"username": "nour_t", "revoked": True}, format="json")
        self.assertEqual(self.as_user(self.student).get(f"/api/programs/{program.slug}/file/").status_code, 403)
        self.assertFalse(self.accept(program).data["granted"])  # accepter de nouveau ne suffit pas
        self.assertEqual(AssetAccess.objects.count(), 1)

    def test_removed_file_is_deleted(self):
        program = self.published()
        path = program.asset.path
        with self.captureOnCommitCallbacks(execute=True):
            r = self.as_user(self.org).patch(f"/api/org/programs/{program.pk}/", {"remove_asset": "true"}, format="multipart")
        self.assertEqual((r.status_code, r.data["asset_name"]), (200, ""))
        self.assertFalse(Path(path).exists())

    def test_report_on_a_named_target(self):
        program = self.published()
        self.program = program
        ok = self.submit(target="Firmware  Serrure 2.1", owasp="I01")
        self.assertEqual(ok.status_code, 201, ok.data)
        self.assertEqual(ok.data["scope"]["verdict"], IN_SCOPE)
        self.assertIn("target_url", self.submit(target="serveur de mise à jour", owasp="I01").data["errors"])
        self.assertIn("owasp", self.submit(target="firmware serrure 2.1", owasp="A03").data["errors"])
