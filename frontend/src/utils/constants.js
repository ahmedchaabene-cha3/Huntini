// Referentiels de l'objectif 1 (bareme, statuts). L'API expose les memes valeurs via /api/meta/.

export const SEVERITIES = [
  {
    value: "critical",
    label: "Critique",
    points: 100,
    examples: "Injection SQL, exécution de code à distance",
  },
  {
    value: "high",
    label: "Élevée",
    points: 50,
    examples: "XSS stocké, contournement d'authentification",
  },
  {
    value: "medium",
    label: "Moyenne",
    points: 20,
    examples: "Énumération de comptes, mauvaise configuration",
  },
  { value: "low", label: "Faible", points: 5, examples: "Fuite d'information mineure" },
];
export const SEVERITY = Object.fromEntries(SEVERITIES.map((s) => [s.value, s]));

export const STATUSES = {
  new: "Nouveau",
  review: "En analyse",
  valid: "Validé",
  refused: "Refusé",
  duplicate: "Doublon",
  fixed: "Corrigé",
};

export const PROGRAM_STATUSES = {
  draft: "Brouillon",
  pending: "En validation",
  published: "Publié",
  changes_requested: "Correction demandée",
};

export const OWASP = [
  ["A01", "A01 : Contrôle d'accès défaillant"],
  ["A02", "A02 : Défaillances cryptographiques"],
  ["A03", "A03 : Injection"],
  ["A04", "A04 : Conception non sécurisée"],
  ["A05", "A05 : Mauvaise configuration de sécurité"],
  ["A06", "A06 : Composants vulnérables et obsolètes"],
  ["A07", "A07 : Identification et authentification"],
  ["A08", "A08 : Intégrité des logiciels et des données"],
  ["A09", "A09 : Journalisation et surveillance insuffisantes"],
  ["A10", "A10 : Falsification de requête côté serveur (SSRF)"],
];

export const KINDS = [
  { value: "web", label: "Web" },
  { value: "api", label: "API" },
  { value: "mobile", label: "Mobile" },
];

export { ROLE_HOME, ROLE_LABEL } from "./roles";

export const DEMO_PASSWORD = "Huntini-demo-2026";
export const DEMO_ACCOUNTS = [
  { role: "student", label: "Étudiant", email: "nour.t@universite.example" },
  { role: "organization", label: "Organisation", email: "contact@club-numerique.example" },
  { role: "admin", label: "Administration", email: "admin@huntini.example" },
];
