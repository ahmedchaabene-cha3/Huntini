import { tr } from "../i18n";
// Referentiels (bareme, statuts, OWASP). L'API expose les memes valeurs via /api/meta/.

export const SEVERITIES = [
  {
    value: "critical",
    label: tr("Critique"),
    points: 100,
    examples: tr("Injection SQL, exécution de code à distance"),
  },
  {
    value: "high",
    label: tr("Élevée"),
    points: 50,
    examples: tr("Contournement d'authentification"),
  },
  {
    value: "medium",
    label: tr("Moyenne"),
    points: 20,
    examples: tr("Énumération de comptes, mauvaise configuration"),
  },
  { value: "low", label: tr("Faible"), points: 5, examples: tr("Fuite d'information mineure") },
];
export const SEVERITY = Object.fromEntries(SEVERITIES.map((s) => [s.value, s]));

export const STATUSES = {
  new: tr("Nouveau"),
  review: tr("En analyse"),
  valid: tr("Validé"),
  refused: tr("Refusé"),
  duplicate: tr("Doublon"),
  fixed: tr("Corrigé"),
};

/** Faille reconnue par l'organisation : elle rapporte des points. */
export const isValidated = (status) => status === "valid" || status === "fixed";

export const PROGRAM_STATUSES = {
  draft: tr("Brouillon"),
  pending: tr("En validation"),
  published: tr("Publié"),
  changes_requested: tr("Correction demandée"),
};

export const OWASP = [
  ["A01", tr("A01 : Contrôle d'accès défaillant")],
  ["A02", tr("A02 : Défaillances cryptographiques")],
  ["A03", tr("A03 : Injection")],
  ["A04", tr("A04 : Conception non sécurisée")],
  ["A05", tr("A05 : Mauvaise configuration de sécurité")],
  ["A06", tr("A06 : Composants vulnérables et obsolètes")],
  ["A07", tr("A07 : Identification et authentification")],
  ["A08", tr("A08 : Intégrité des logiciels et des données")],
  ["A09", tr("A09 : Journalisation et surveillance insuffisantes")],
  ["A10", tr("A10 : Falsification de requête côté serveur (SSRF)")],
  // OWASP IoT Top 10 (2018), puis OWASP Top 10 for LLM Applications (2025)
  ["I01", tr("I01 : Mots de passe faibles ou codés en dur")],
  ["I02", tr("I02 : Services réseau non sécurisés")],
  ["I03", tr("I03 : Interfaces de l'écosystème non sécurisées")],
  ["I04", tr("I04 : Mise à jour non sécurisée")],
  ["I05", tr("I05 : Composants non sécurisés ou obsolètes")],
  ["I06", tr("I06 : Protection insuffisante de la vie privée")],
  ["I07", tr("I07 : Transfert et stockage de données non sécurisés")],
  ["I08", tr("I08 : Absence de gestion des appareils")],
  ["I09", tr("I09 : Réglages par défaut non sécurisés")],
  ["I10", tr("I10 : Manque de protection physique")],
  ["L01", tr("L01 : Injection de prompt")],
  ["L02", tr("L02 : Divulgation d'informations sensibles")],
  ["L03", tr("L03 : Chaîne d'approvisionnement")],
  ["L04", tr("L04 : Empoisonnement des données ou du modèle")],
  ["L05", tr("L05 : Mauvais traitement des sorties")],
  ["L06", tr("L06 : Autonomie excessive de l'agent")],
  ["L07", tr("L07 : Fuite du prompt système")],
  ["L08", tr("L08 : Faiblesses des vecteurs et embeddings")],
  ["L09", tr("L09 : Désinformation")],
  ["L10", tr("L10 : Consommation non maîtrisée")],
];
/** Types de faille proposes pour un type de cible. */
export const owaspFor = (kind) =>
  OWASP.filter(([code]) => code[0] === ({ embedded: "I", ai: "L" }[kind] ?? "A"));

export const KINDS = [
  { value: "web", label: "Web" },
  { value: "api", label: "API" },
  { value: "mobile", label: "Mobile" },
  { value: "embedded", label: tr("Embarqué") },
  { value: "ai", label: tr("IA") },
];
/** Cibles designees par un nom (« firmware serrure 2.1 ») et non par un domaine. */
export const isNamedKind = (kind) => kind === "embedded" || kind === "ai";
/** Types pour lesquels une organisation peut deposer un fichier ou un acces dans le sas. */
export const hasAirlock = (kind) => kind === "mobile" || isNamedKind(kind);

// Recompenses (memes valeurs que backend/bounty/constants.py), montants en dinars tunisiens.
export const REWARD_TYPES = [
  ["none", tr("Points seulement")],
  ["certificate", tr("Attestation")],
  ["gift", tr("Cadeau")],
  ["money", tr("Prime en dinars")],
];
export const REWARD_TYPE = Object.fromEntries(REWARD_TYPES);

export const REWARD_MIN = 200;
export const REWARD_MAX = 2000;
// Primes conseillees (DT) par type d'organisation : critique, elevee, moyenne, faible.
export const REWARD_SUGGESTED = {
  startup: [2000, 1200, 600, 200],
  university: [1500, 800, 400, 200],
  association: [800, 500, 300, 200],
  club: [800, 500, 300, 200],
  other: [800, 500, 300, 200],
};

// statut -> [libelle, classe de la pastille]
export const REWARD_STATUSES = {
  due: [tr("À verser"), "st-reward-due"],
  paid: [tr("Versée"), "st-review"],
  received: [tr("Reçue"), "st-valid"],
  disputed: [tr("Contestée"), "st-refused"],
};

// Profils (memes valeurs que backend/accounts/models.py).
export const STUDY_LEVELS = [
  ["licence1", tr("Licence 1")],
  ["licence2", tr("Licence 2")],
  ["licence3", tr("Licence 3")],
  ["prepa", tr("Cycle préparatoire")],
  ["ingenieur1", tr("Cycle ingénieur, 1re année")],
  ["ingenieur2", tr("Cycle ingénieur, 2e année")],
  ["ingenieur3", tr("Cycle ingénieur, 3e année")],
  ["master1", "Master 1"],
  ["master2", "Master 2"],
  ["doctorat", tr("Doctorat")],
];

export const SKILLS = [
  ["web", "Web"],
  ["api", "API"],
  ["mobile", "Mobile"],
  ["network", tr("Réseau")],
  ["crypto", tr("Cryptographie")],
  ["reverse", tr("Rétro-ingénierie")],
  ["forensics", tr("Forensique")],
  ["osint", "OSINT"],
  ["cloud", "Cloud"],
  ["code_review", tr("Revue de code")],
  ["embedded", tr("Systèmes embarqués")],
  ["ai", tr("Sécurité de l'IA")],
];

// Avatars : memes codes que backend/accounts/models.py, dessins dans components/hunter.
export const STUDENT_AVATARS = [
  ["classic", "Hunter"],
  ["hoodie", tr("Capuche")],
  ["detective", tr("Détective")],
  ["ninja", "Ninja"],
  ["wizard", tr("Magicien")],
  ["astronaut", tr("Astronaute")],
  ["pirate", "Pirate"],
  ["gamer", "Gamer"],
];
export const ORGANIZATION_AVATARS = [
  ["tower", tr("Antenne")],
  ["school", tr("École")],
  ["rocket", tr("Fusée")],
  ["lighthouse", tr("Phare")],
  ["server", tr("Serveur")],
  ["dish", tr("Parabole")],
  ["factory", tr("Usine")],
  ["chip", tr("Puce")],
];

export const ORG_TYPES = [
  ["club", "Club"],
  ["association", "Association"],
  ["startup", "Startup"],
  ["university", tr("Service de l'université")],
  ["other", tr("Autre")],
];

export { ROLE_HOME, ROLE_LABEL } from "./roles";

export const DEMO_PASSWORD = "Huntini-demo-2026";
export const DEMO_ACCOUNTS = [
  { role: "student", label: tr("Étudiant"), email: "nour.t@universite.example" },
  { role: "organization", label: tr("Organisation"), email: "contact@club-numerique.example" },
  { role: "admin", label: "Administration", email: "admin@huntini.example" },
];
