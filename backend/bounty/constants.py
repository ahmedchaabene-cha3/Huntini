"""Referentiels metier : bareme, statuts, OWASP, recompenses, badges."""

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
    # OWASP IoT Top 10 (2018) : programmes embarques
    ("I01", "I01 : Mots de passe faibles ou codés en dur"),
    ("I02", "I02 : Services réseau non sécurisés"),
    ("I03", "I03 : Interfaces de l'écosystème non sécurisées"),
    ("I04", "I04 : Mise à jour non sécurisée"),
    ("I05", "I05 : Composants non sécurisés ou obsolètes"),
    ("I06", "I06 : Protection insuffisante de la vie privée"),
    ("I07", "I07 : Transfert et stockage de données non sécurisés"),
    ("I08", "I08 : Absence de gestion des appareils"),
    ("I09", "I09 : Réglages par défaut non sécurisés"),
    ("I10", "I10 : Manque de protection physique"),
    # OWASP Top 10 for LLM Applications (2025) : programmes IA
    ("L01", "L01 : Injection de prompt"),
    ("L02", "L02 : Divulgation d'informations sensibles"),
    ("L03", "L03 : Chaîne d'approvisionnement"),
    ("L04", "L04 : Empoisonnement des données ou du modèle"),
    ("L05", "L05 : Mauvais traitement des sorties"),
    ("L06", "L06 : Autonomie excessive de l'agent"),
    ("L07", "L07 : Fuite du prompt système"),
    ("L08", "L08 : Faiblesses des vecteurs et embeddings"),
    ("L09", "L09 : Désinformation"),
    ("L10", "L10 : Consommation non maîtrisée"),
]

# Libelle court utilise sur le profil public (le detail technique reste prive).
OWASP_SHORT = {
    "A01": "Contrôle d'accès", "A02": "Cryptographie", "A03": "Injection",
    "A04": "Conception", "A05": "Mauvaise configuration", "A06": "Composant vulnérable",
    "A07": "Authentification", "A08": "Intégrité", "A09": "Journalisation", "A10": "SSRF",
    "I01": "Mots de passe faibles", "I02": "Services réseau", "I03": "Interfaces", "I04": "Mise à jour",
    "I05": "Composant vulnérable", "I06": "Vie privée", "I07": "Transfert et stockage", "I08": "Gestion des appareils",
    "I09": "Réglages par défaut", "I10": "Protection physique",
    "L01": "Injection de prompt", "L02": "Divulgation d'informations", "L03": "Chaîne d'approvisionnement",
    "L04": "Empoisonnement", "L05": "Sorties mal traitées", "L06": "Autonomie excessive", "L07": "Fuite du prompt système",
    "L08": "Vecteurs et embeddings", "L09": "Désinformation", "L10": "Consommation non maîtrisée",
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

# Failles reconnues : elles rapportent des points et comptent dans le classement.
VALIDATED_STATUSES = (STATUS_VALID, STATUS_FIXED)
OPEN_STATUSES = (STATUS_NEW, STATUS_REVIEW)
DISPUTABLE_STATUSES = (STATUS_REFUSED, STATUS_DUPLICATE)

KIND_EMBEDDED, KIND_AI = "embedded", "ai"
PROGRAM_KIND_CHOICES = [
    ("web", "Web"), ("api", "API"), ("mobile", "Mobile"), (KIND_EMBEDDED, "Embarqué"), (KIND_AI, "IA"),
]
# Cibles designees par un nom (« firmware serrure 2.1 ») et non par un domaine. Elles passent par le
# sas : l'organisation y depose un fichier ou un acces de test, sans ouvrir son reseau.
NAMED_KINDS = (KIND_EMBEDDED, KIND_AI)
OWASP_PREFIX = {KIND_EMBEDDED: "I", KIND_AI: "L"}  # les autres types suivent le Top 10 web (A)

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

# Recompenses : choisies par l'organisation, versees directement a l'etudiant.
# Huntini suit le versement mais ne manipule ni argent, ni coordonnees bancaires.
REWARD_NONE, REWARD_CERTIFICATE, REWARD_GIFT, REWARD_MONEY = "none", "certificate", "gift", "money"
REWARD_TYPE_CHOICES = [
    (REWARD_NONE, "Points seulement"),
    (REWARD_CERTIFICATE, "Attestation"),
    (REWARD_GIFT, "Cadeau"),
    (REWARD_MONEY, "Prime en dinars"),
]
REWARD_MIN, REWARD_MAX = 200, 2000  # prime en dinars tunisiens ; 0 : points seulement

# Primes conseillees (DT) selon le type d'organisation, de la faille critique a la faille faible.
# Plus la structure a de moyens et d'utilisateurs a proteger, plus la prime conseillee est haute.
REWARD_SUGGESTED = {
    "startup": (2000, 1200, 600, 200),
    "university": (1500, 800, 400, 200),
    "association": (800, 500, 300, 200),
    "club": (800, 500, 300, 200),
    "other": (800, 500, 300, 200),
}
REWARD_DELAY_DAYS = 14  # delai laisse a l'organisation avant qu'un non-versement soit signalable

REWARD_DUE, REWARD_PAID, REWARD_RECEIVED, REWARD_DISPUTED = "due", "paid", "received", "disputed"
REWARD_STATUS_CHOICES = [
    (REWARD_DUE, "À verser"),
    (REWARD_PAID, "Versée"),
    (REWARD_RECEIVED, "Reçue"),
    (REWARD_DISPUTED, "Contestée"),
]

# Badges.
BADGES = [
    {"code": "first", "label": "Première faille", "description": "Une première faille validée."},
    {"code": "critical", "label": "Faille critique", "description": "Une faille critique validée."},
    {"code": "five", "label": "5 failles", "description": "Cinq failles validées."},
    {"code": "ten", "label": "10 failles", "description": "Dix failles validées."},
    {"code": "fixer", "label": "Correction suivie", "description": "Une faille signalée a été corrigée."},
]
