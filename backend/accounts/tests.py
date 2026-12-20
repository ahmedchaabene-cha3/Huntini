from django.test import TestCase
from rest_framework.test import APIClient

from bounty import constants as c
from bounty.models import Program

from .models import User

PWD = "Un-mot-de-passe-solide-42"


class ProfileTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user("nour_t", "nour@universite.example", PWD, role="student")
        self.org = User.objects.create_user("club", "club@club.example", PWD, role="organization", display_name="Club")
        self.admin = User.objects.create_user("admin", "admin@huntini.example", PWD, role="admin")
        self.program = Program.objects.create(
            owner=self.org, name="Portail", description="d", scope_in="app.club.example", status=c.PROGRAM_PUBLISHED,
        )
        self.client = APIClient()

    def patch(self, user, **data):
        self.client.force_authenticate(user)
        return self.client.patch("/api/auth/me/", data, format="json")

    def public(self, url):
        return APIClient().get(url).data

    def test_student_profile_is_saved_and_published(self):
        r = self.patch(
            self.student, university="SUP'COM", field_of_study="Cybersécurité", study_level="master1",
            skills=["web", "crypto", "web"], website="https://nour.example",
            github="https://github.com/nour", linkedin="https://tn.linkedin.com/in/nour",
        )
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["user"]["skills"], ["web", "crypto"])
        page = self.public("/api/researchers/nour_t/")
        self.assertEqual(page["university"], "SUP'COM")
        self.assertEqual(page["study_level"], "Master 1")
        self.assertEqual(page["skills"], ["Web", "Cryptographie"])
        self.assertEqual(page["github"], "https://github.com/nour")

    def test_real_name_is_public_only_with_consent(self):
        self.patch(self.student, first_name="Nour", last_name="Trabelsi")
        self.assertEqual(self.public("/api/researchers/nour_t/")["real_name"], "")
        self.patch(self.student, show_real_name=True)
        self.assertEqual(self.public("/api/researchers/nour_t/")["real_name"], "Nour Trabelsi")

    def test_links_must_point_to_the_right_site(self):
        for field, url in [
            ("github", "https://evil.example/github.com"),
            ("github", "https://github.com@evil.example/x"),
            ("github", "https://github.com.evil.example/x"),
            ("linkedin", "https://notlinkedin.com/in/x"),
            ("website", "javascript:alert(1)"),
            ("website", "ftp://club.example/x"),
        ]:
            r = self.patch(self.student, **{field: url})
            self.assertEqual(r.status_code, 400, url)
            self.assertIn(field, r.data["errors"])

    def test_unknown_choices_are_refused(self):
        self.assertIn("skills", self.patch(self.student, skills=["magie"]).data["errors"])
        self.assertIn("study_level", self.patch(self.student, study_level="x").data["errors"])
        self.assertIn("org_type", self.patch(self.org, org_type="x").data["errors"])

    def test_locked_fields_and_other_role_fields_are_ignored(self):
        self.patch(self.student, username="pirate", email="x@evil.example", role="admin", email_verified=True, city="Tunis")
        self.student.refresh_from_db()
        self.assertEqual(
            (self.student.username, self.student.email, self.student.role, self.student.email_verified, self.student.city),
            ("nour_t", "nour@universite.example", "student", False, ""),
        )

    def test_organization_name_is_required(self):
        self.assertIn("display_name", self.patch(self.org, display_name="  ").data["errors"])

    def test_program_page_shows_organization_but_not_contact_person(self):
        self.patch(
            self.org, bio="Club d'informatique", org_type="club", city="Tunis", contact_person="Mme Ben Salah",
            contact_email="contact@club.example", website="https://club.example",
            linkedin="https://www.linkedin.com/company/club",
        )
        r = APIClient().get(f"/api/programs/{self.program.slug}/")
        self.assertEqual(r.data["org"]["type"], "Club")
        self.assertEqual(r.data["org"]["website"], "https://club.example")
        self.assertEqual(r.data["org"]["linkedin"], "https://www.linkedin.com/company/club")
        self.assertNotIn("Ben Salah", r.content.decode())
        self.assertNotIn("club@club.example", r.content.decode())  # email de connexion
        self.client.force_authenticate(self.admin)
        r = self.client.get(f"/api/admin/programs/{self.program.pk}/")
        self.assertEqual(r.data["contact_person"], "Mme Ben Salah")

    def test_avatar_must_belong_to_the_role(self):
        self.assertEqual(self.patch(self.student, avatar="ninja").data["user"]["avatar"], "ninja")
        self.assertEqual(self.public("/api/researchers/nour_t/")["avatar"], "ninja")
        self.assertEqual(self.patch(self.student, avatar="rocket").status_code, 400)
        self.assertEqual(self.patch(self.org, avatar="ninja").status_code, 400)
        self.assertEqual(self.patch(self.org, avatar="", org_type="startup").data["user"]["avatar"], "rocket")
