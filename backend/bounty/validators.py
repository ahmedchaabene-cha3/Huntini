"""Controle des fichiers televerses : extension, taille et signature reelle du contenu."""
import re
from pathlib import Path

from django.conf import settings
from rest_framework.exceptions import ValidationError

SIGNATURES = {
    ".png": [b"\x89PNG\r\n\x1a\n"],
    ".jpg": [b"\xff\xd8\xff"],
    ".jpeg": [b"\xff\xd8\xff"],
    ".pdf": [b"%PDF-"],
}
HOST_PATTERN = re.compile(r"^(\*\.)?([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")


def validate_upload(file, allowed=(".png", ".jpg", ".jpeg", ".pdf")):
    ext = Path(file.name).suffix.lower()
    if ext not in allowed:
        raise ValidationError(f"Format non accepté. Formats autorisés : {', '.join(a[1:].upper() for a in allowed)}.")
    if file.size > settings.UPLOAD_MAX_BYTES:
        raise ValidationError("Fichier trop volumineux (10 Mo maximum).")
    head = file.read(16)
    file.seek(0)
    if not any(head.startswith(sig) for sig in SIGNATURES[ext]):
        raise ValidationError("Le contenu du fichier ne correspond pas à son extension.")
    return file


def validate_scope_lines(lines, field):
    bad = [line for line in lines if not HOST_PATTERN.match(line)]
    if bad:
        raise ValidationError({field: f"Domaine invalide : {bad[0]}. Un nom de domaine par ligne, ex. app.exemple.example."})
