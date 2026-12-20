"""Verification automatique du perimetre.

C'est ce controle cote serveur qui fait foi ; celui du navigateur n'est qu'une
aide a la saisie (meme algorithme, voir frontend/src/utils/scope.js).
"""
from urllib.parse import urlsplit

IN_SCOPE = "in"
OUT_OF_SCOPE = "out"
NOT_LISTED = "unlisted"
INVALID = "invalid"


def parse_lines(text):
    """Une entree par ligne, normalisee en minuscules, sans doublons."""
    seen, out = set(), []
    for raw in (text or "").splitlines():
        item = " ".join(raw.lower().split())
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


def extract_host(value):
    raw = (value or "").strip()
    if not raw:
        return None
    if "://" not in raw:
        raw = "https://" + raw
    try:
        parts = urlsplit(raw)
        host = parts.hostname
        _ = parts.port  # leve ValueError si le port est invalide
    except ValueError:
        return None
    if not host or " " in host or "." not in host:
        return None
    return host.rstrip(".").lower()


def host_matches(host, pattern):
    """'app.x.example' ou '*.x.example' (sous-domaines uniquement)."""
    pattern = pattern.strip().lower()
    if pattern.startswith("*."):
        base = pattern[2:]
        return host.endswith("." + base)
    return host == pattern


def check_scope(target, scope_in, scope_out, named=False):
    """Retourne (verdict, host). Les exclusions passent avant le perimetre.

    named : cibles designees par un nom (embarque, IA), comparees mot pour mot sans tenir compte de la casse.
    """
    if named:
        name = " ".join((target or "").lower().split())
        if not name:
            return INVALID, None
        verdict = OUT_OF_SCOPE if name in scope_out else IN_SCOPE if name in scope_in else NOT_LISTED
        return verdict, name
    host = extract_host(target)
    if host is None:
        return INVALID, None
    if any(host_matches(host, p) for p in scope_out):
        return OUT_OF_SCOPE, host
    if any(host_matches(host, p) for p in scope_in):
        return IN_SCOPE, host
    return NOT_LISTED, host
