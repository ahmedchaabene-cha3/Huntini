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


# Fichier du sas : jamais ouvert ni execute par Huntini, toujours servi en telechargement.
ASSET_SIGNATURES = {
    ".zip": [b"PK\x03\x04"], ".apk": [b"PK\x03\x04"], ".gz": [b"\x1f\x8b"], ".elf": [b"\x7fELF"],
    ".bin": None, ".img": None, ".hex": [b":"],
}
TARGET_PATTERN = re.compile(r"^[\w][\w .,:()+/'’-]{2,79}$")


def validate_asset(file):
    ext = Path(file.name).suffix.lower()
    if ext not in ASSET_SIGNATURES:
        formats = ", ".join(a[1:].upper() for a in ASSET_SIGNATURES)
        raise ValidationError(f"Format non accepté. Formats autorisés : {formats}.")
    if file.size > settings.ASSET_MAX_BYTES:
        raise ValidationError("Fichier trop volumineux (50 Mo maximum).")
    head = file.read(16)
    file.seek(0)
    signatures = ASSET_SIGNATURES[ext]
    if signatures and not any(head.startswith(sig) for sig in signatures):
        raise ValidationError("Le contenu du fichier ne correspond pas à son extension.")
    return file


def validate_target_names(lines, field):
    bad = [line for line in lines if not TARGET_PATTERN.match(line)]
    if bad:
        raise ValidationError({field: f"Nom de cible invalide : {bad[0]}. De 3 à 80 caractères."})
