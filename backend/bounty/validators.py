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


def _check_file(file, signatures, max_bytes):
    """Controle commun. `signatures` : extension -> debuts de fichier admis (None : format sans signature)."""
    ext = Path(file.name).suffix.lower()
    if ext not in signatures:
        formats = ", ".join(e[1:].upper() for e in signatures)
        raise ValidationError(f"Format non accepté. Formats autorisés : {formats}.")
    if file.size > max_bytes:
        raise ValidationError(f"Fichier trop volumineux ({max_bytes // (1024 * 1024)} Mo maximum).")
    head = file.read(16)
    file.seek(0)
    expected = signatures[ext]
    if expected and not any(head.startswith(sig) for sig in expected):
        raise ValidationError("Le contenu du fichier ne correspond pas à son extension.")
    return file


def validate_upload(file, allowed=(".png", ".jpg", ".jpeg", ".pdf")):
    return _check_file(file, {ext: SIGNATURES[ext] for ext in allowed}, settings.UPLOAD_MAX_BYTES)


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
    return _check_file(file, ASSET_SIGNATURES, settings.ASSET_MAX_BYTES)


def validate_target_names(lines, field):
    bad = [line for line in lines if not TARGET_PATTERN.match(line)]
    if bad:
        raise ValidationError({field: f"Nom de cible invalide : {bad[0]}. De 3 à 80 caractères."})
