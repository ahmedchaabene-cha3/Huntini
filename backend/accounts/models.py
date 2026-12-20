import zlib

from django.contrib.auth.models import AbstractUser
from django.db import models

# Avatars « Hunter » (dessins dans frontend/src/components/hunter/HunterAvatar.jsx) : une famille par role.
STUDENT_AVATARS = ["classic", "hoodie", "detective", "ninja", "wizard", "astronaut", "pirate", "gamer"]
ORGANIZATION_AVATARS = ["tower", "school", "rocket", "lighthouse", "server", "dish", "factory", "chip"]
# Avatar d'une organisation qui n'a rien choisi, selon son type.
ORG_TYPE_AVATAR = {"club": "tower", "association": "lighthouse", "startup": "rocket", "university": "school"}


class User(AbstractUser):
    """Utilisateur Huntini. Le pseudo public est le champ username."""

    class Role(models.TextChoices):
        STUDENT = "student", "Étudiant"
        ORGANIZATION = "organization", "Organisation"
        ADMIN = "admin", "Administrateur"

    class StudyLevel(models.TextChoices):
        LICENCE1 = "licence1", "Licence 1"
        LICENCE2 = "licence2", "Licence 2"
        LICENCE3 = "licence3", "Licence 3"
        PREPA = "prepa", "Cycle préparatoire"
        ENGINEER1 = "ingenieur1", "Cycle ingénieur, 1re année"
        ENGINEER2 = "ingenieur2", "Cycle ingénieur, 2e année"
        ENGINEER3 = "ingenieur3", "Cycle ingénieur, 3e année"
        MASTER1 = "master1", "Master 1"
        MASTER2 = "master2", "Master 2"
        PHD = "doctorat", "Doctorat"

    class Skill(models.TextChoices):
        WEB = "web", "Web"
        API = "api", "API"
        MOBILE = "mobile", "Mobile"
        NETWORK = "network", "Réseau"
        CRYPTO = "crypto", "Cryptographie"
        REVERSE = "reverse", "Rétro-ingénierie"
        FORENSICS = "forensics", "Forensique"
        OSINT = "osint", "OSINT"
        CLOUD = "cloud", "Cloud"
        CODE_REVIEW = "code_review", "Revue de code"
        EMBEDDED = "embedded", "Systèmes embarqués"
        AI = "ai", "Sécurité de l'IA"

    class OrgType(models.TextChoices):
        CLUB = "club", "Club"
        ASSOCIATION = "association", "Association"
        STARTUP = "startup", "Startup"
        UNIVERSITY = "university", "Service de l'université"
        OTHER = "other", "Autre"

    email = models.EmailField("email", unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    display_name = models.CharField("nom affiché", max_length=120, blank=True)
    bio = models.TextField(blank=True, max_length=600)
    website = models.URLField(blank=True)
    linkedin = models.URLField("LinkedIn", blank=True)
    avatar = models.CharField(max_length=20, blank=True)  # vide : avatar par defaut (avatar_code)

    # Profil etudiant. Le prenom et le nom (AbstractUser) restent prives sans accord explicite.
    show_real_name = models.BooleanField("afficher le nom réel", default=False)
    university = models.CharField("établissement", max_length=120, blank=True)
    field_of_study = models.CharField("filière", max_length=120, blank=True)
    study_level = models.CharField("niveau d'études", max_length=20, choices=StudyLevel.choices, blank=True)
    skills = models.JSONField("compétences", default=list, blank=True)
    github = models.URLField("GitHub", blank=True)

    # Profil organisation. La personne a contacter n'est visible que par l'equipe Huntini.
    org_type = models.CharField("type d'organisation", max_length=20, choices=OrgType.choices, blank=True)
    city = models.CharField("ville", max_length=80, blank=True)
    contact_person = models.CharField("personne à contacter", max_length=120, blank=True)
    contact_email = models.EmailField("email de contact public", blank=True)

    email_verified = models.BooleanField(default=False)

    REQUIRED_FIELDS = ["email"]

    class Meta:
        ordering = ["username"]

    @property
    def public_name(self):
        return self.display_name or self.username

    @property
    def public_real_name(self):
        """Prenom et nom, seulement si l'etudiant a choisi de les afficher."""
        return self.get_full_name() if self.show_real_name else ""

    @property
    def skill_labels(self):
        labels = dict(self.Skill.choices)
        return [labels[s] for s in self.skills if s in labels]

    @property
    def initials(self):
        name = self.public_name.replace("_", " ").replace("-", " ").split()
        if len(name) >= 2:
            return (name[0][0] + name[1][0]).upper()
        return self.public_name[:2].upper()

    @property
    def avatar_choices(self):
        if self.is_organization:
            return ORGANIZATION_AVATARS
        return STUDENT_AVATARS if self.is_student else ["classic"]

    @property
    def avatar_code(self):
        """Avatar affiche : celui choisi, sinon un avatar stable deduit du type ou du pseudo."""
        choices = self.avatar_choices
        if self.avatar in choices:
            return self.avatar
        if self.is_organization:
            return ORG_TYPE_AVATAR.get(self.org_type, "server")
        return choices[zlib.crc32(self.username.encode()) % len(choices)]

    @property
    def is_student(self):
        return self.role == self.Role.STUDENT

    @property
    def is_organization(self):
        return self.role == self.Role.ORGANIZATION

    @property
    def is_platform_admin(self):
        return self.role == self.Role.ADMIN or self.is_superuser

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = self.Role.ADMIN
        super().save(*args, **kwargs)
