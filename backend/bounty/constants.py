"""Referentiels metier repris de l'objectif 1 (bareme, statuts, OWASP)."""

SEVERITY_CHOICES = [
    ("critical", "Critique"),
    ("high", "Élevée"),
    ("medium", "Moyenne"),
    ("low", "Faible"),
]
SEVERITY_POINTS = {"critical": 100, "high": 50, "medium": 20, "low": 5}

OWASP_CHOICES = [
    ("A01", "A01 : Contrôle d'accès défaillant"),
    ("A02", "A02 : Défaillances cryptographiques"),
    ("A03", "A03 : Injection"),
    ("A04", "A04 : Conception non sécurisée"),
    ("A05", "A05 : Mauvaise configuration de sécurité"),
    ("A06", "A06 : Composants vulnérables et obsolètes"),
    ("A07", "A07 : Identification et authentification"),
    ("A08", "A08 : Intégrité des logiciels et des données"),
    ("A09", "A09 : Journalisation et surveillance insuffisantes"),
    ("A10", "A10 : Falsification de requête côté serveur (SSRF)"),
]

# Libelle court utilise sur le profil public (le detail technique reste prive).
OWASP_SHORT = {
    "A01": "Contrôle d'accès", "A02": "Cryptographie", "A03": "Injection",
    "A04": "Conception", "A05": "Mauvaise configuration", "A06": "Composant vulnérable",
    "A07": "Authentification", "A08": "Intégrité", "A09": "Journalisation", "A10": "SSRF",
}

STATUS_NEW = "new"
STATUS_REVIEW = "review"
STATUS_VALID = "valid"
STATUS_REFUSED = "refused"
STATUS_DUPLICATE = "duplicate"
STATUS_FIXED = "fixed"

REPORT_STATUS_CHOICES = [
    (STATUS_NEW, "Nouveau"),
    (STATUS_REVIEW, "En analyse"),
    (STATUS_VALID, "Validé"),
    (STATUS_REFUSED, "Refusé"),
    (STATUS_DUPLICATE, "Doublon"),
    (STATUS_FIXED, "Corrigé"),
]
STATUS_LABELS = dict(REPORT_STATUS_CHOICES)

# Transitions autorisees : toute autre transition est refusee par l'API.
TRANSITIONS = {
    STATUS_NEW: {STATUS_REVIEW},
    STATUS_REVIEW: {STATUS_VALID, STATUS_REFUSED, STATUS_DUPLICATE},
    STATUS_VALID: {STATUS_FIXED},
    STATUS_REFUSED: set(),
    STATUS_DUPLICATE: set(),
    STATUS_FIXED: set(),
}

# Statuts qui comptent dans le classement.
REWARDED_STATUSES = (STATUS_VALID, STATUS_FIXED)
OPEN_STATUSES = (STATUS_NEW, STATUS_REVIEW)
DISPUTABLE_STATUSES = (STATUS_REFUSED, STATUS_DUPLICATE)

PROGRAM_KIND_CHOICES = [("web", "Web"), ("api", "API"), ("mobile", "Mobile")]

PROGRAM_DRAFT = "draft"
PROGRAM_PENDING = "pending"
PROGRAM_PUBLISHED = "published"
PROGRAM_CHANGES = "changes_requested"
PROGRAM_STATUS_CHOICES = [
    (PROGRAM_DRAFT, "Brouillon"),
    (PROGRAM_PENDING, "En validation"),
    (PROGRAM_PUBLISHED, "Publié"),
    (PROGRAM_CHANGES, "Correction demandée"),
]

# Badges (extension de l'objectif 1).
BADGES = [
    {"code": "first", "label": "Première faille", "description": "Une première faille validée."},
    {"code": "critical", "label": "Faille critique", "description": "Une faille critique validée."},
    {"code": "five", "label": "5 failles", "description": "Cinq failles validées."},
    {"code": "ten", "label": "10 failles", "description": "Dix failles validées."},
    {"code": "fixer", "label": "Correction suivie", "description": "Une faille signalée a été corrigée."},
]
