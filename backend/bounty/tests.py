import warnings

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.paginator import UnorderedObjectListWarning
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User

from . import constants as c
from .models import Dispute, Program, Report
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

    def test_invalid_scope_domain_is_rejected(self):
        r = self.as_user(self.org).post("/api/org/programs/", {"name": "X", "description": "d", "scope_in": "pas un domaine"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("scope_in", r.data["errors"])

    def test_student_cannot_access_admin_api(self):
        self.assertEqual(self.as_user(self.student).get("/api/admin/dashboard/").status_code, 403)


class PaginationTests(BaseAPITest):
    """Objectif 4 : pagination optionnelle (?page=) des listes qui peuvent grandir."""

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
        # Ordre par defaut inchange : ordre de creation des programmes.
        self.assertEqual([p["name"] for p in first][1:3], ["Programme 00", "Programme 01"])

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

    def test_email_verification_token(self):
        from accounts.views import make_verification_token
        u = User.objects.create_user("v", "v@universite.example", PWD)
        token = self.csrf()
        r = self.client.post("/api/auth/verify/", {"token": make_verification_token(u)}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 200)
        u.refresh_from_db()
        self.assertTrue(u.email_verified)
        r = self.client.post("/api/auth/verify/", {"token": "falsifie"}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code, 400)
