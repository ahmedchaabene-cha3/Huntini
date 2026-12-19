import uuid
from pathlib import Path

from django.conf import settings
from django.db import models
from django.utils.text import slugify

from . import constants as c
from .scope import parse_lines


def _private_path(folder, filename):
    # Nom de fichier regenere : le nom d'origine n'est jamais utilise sur le disque.
    ext = Path(filename).suffix.lower()[:8]
    return f"{folder}/{uuid.uuid4().hex}{ext}"


def evidence_path(instance, filename):
    return _private_path("evidence", filename)


def authorization_path(instance, filename):
    return _private_path("authorizations", filename)


class Program(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="programs")
    name = models.CharField("nom", max_length=120)
    slug = models.SlugField(max_length=140, unique=True)
    kind = models.CharField("type de cible", max_length=10, choices=c.PROGRAM_KIND_CHOICES, default="web")
    description = models.TextField(max_length=2000)
    scope_in = models.TextField("périmètre autorisé", help_text="Un domaine par ligne.")
    scope_out = models.TextField("hors périmètre", blank=True, help_text="Un domaine par ligne.")
    forbidden = models.TextField("méthodes interdites", blank=True, help_text="Une règle par ligne.")
    rules = models.TextField("règles d'engagement", blank=True, help_text="Une règle par ligne.")
    authorization = models.FileField(upload_to=authorization_path, blank=True)
    status = models.CharField(max_length=20, choices=c.PROGRAM_STATUS_CHOICES, default=c.PROGRAM_DRAFT)
    review_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-published_at", "-created_at"]

    def __str__(self):
        return self.name

    @property
    def scope_in_list(self):
        return parse_lines(self.scope_in)

    @property
    def scope_out_list(self):
        return parse_lines(self.scope_out)

    @property
    def primary_domain(self):
        items = self.scope_in_list
        return items[0] if items else ""

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)[:120] or "programme"
            slug, n = base, 2
            while Program.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)


class Report(models.Model):
    program = models.ForeignKey(Program, on_delete=models.CASCADE, related_name="reports")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reports")
    title = models.CharField("titre", max_length=160)
    target_url = models.CharField("URL testée", max_length=500)
    owasp = models.CharField("type de faille", max_length=3, choices=c.OWASP_CHOICES)
    severity_estimated = models.CharField(max_length=10, choices=c.SEVERITY_CHOICES)
    severity_final = models.CharField(max_length=10, choices=c.SEVERITY_CHOICES, blank=True)
    steps = models.TextField("étapes de reproduction", max_length=8000)
    impact = models.TextField("impact", blank=True, max_length=2000)
    attachment = models.FileField(upload_to=evidence_path, blank=True)
    attachment_name = models.CharField(max_length=200, blank=True)
    attachment_size = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=12, choices=c.REPORT_STATUS_CHOICES, default=c.STATUS_NEW)
    points = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    qualified_at = models.DateTimeField(null=True, blank=True)
    fixed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status"]), models.Index(fields=["author", "status"])]

    def __str__(self):
        return f"{self.ref} {self.title}"

    @property
    def ref(self):
        return f"R-{1000 + self.pk}" if self.pk else "R-?"

    @property
    def potential_points(self):
        return c.SEVERITY_POINTS[self.severity_final or self.severity_estimated]


class Comment(models.Model):
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    body = models.TextField(max_length=4000)
    is_system = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class Dispute(models.Model):
    OPEN, UPHELD, OVERTURNED = "open", "upheld", "overturned"
    STATUS_CHOICES = [(OPEN, "Ouvert"), (UPHELD, "Décision maintenue"), (OVERTURNED, "Rapport rouvert")]

    report = models.OneToOneField(Report, on_delete=models.CASCADE, related_name="dispute")
    reason = models.TextField(max_length=2000)
    contested_status = models.CharField(max_length=12, choices=c.REPORT_STATUS_CHOICES)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=OPEN)
    resolution_note = models.TextField(blank=True)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
