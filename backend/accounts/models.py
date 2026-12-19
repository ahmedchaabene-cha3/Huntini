from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Utilisateur Huntini. Le pseudo public est le champ username."""

    class Role(models.TextChoices):
        STUDENT = "student", "Étudiant"
        ORGANIZATION = "organization", "Organisation"
        ADMIN = "admin", "Administrateur"

    email = models.EmailField("email", unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    display_name = models.CharField("nom affiché", max_length=120, blank=True)
    bio = models.TextField(blank=True, max_length=600)
    website = models.URLField(blank=True)
    email_verified = models.BooleanField(default=False)

    REQUIRED_FIELDS = ["email"]

    class Meta:
        ordering = ["username"]

    @property
    def public_name(self):
        return self.display_name or self.username

    @property
    def initials(self):
        name = self.public_name.replace("_", " ").replace("-", " ").split()
        if len(name) >= 2:
            return (name[0][0] + name[1][0]).upper()
        return self.public_name[:2].upper()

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
