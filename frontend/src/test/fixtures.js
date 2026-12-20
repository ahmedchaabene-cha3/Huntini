// Donnees de test : memes formes que les reponses de l'API Django.
export const ORG = { username: "club", name: "Club Numérique Campus", initials: "CN" };

export const PROGRAM = {
  id: 1,
  slug: "portail-du-club",
  name: "Portail du Club Numérique",
  kind: "web",
  kind_label: "Web",
  description: "Application de gestion des membres et des événements du club.",
  primary_domain: "app.club.example",
  report_count: 4,
  validated_count: 2,
  status: "published",
  published_at: "2026-10-01T10:00:00Z",
  org: ORG,
  scope_in: ["app.club.example", "*.api.club.example"],
  scope_out: ["admin.club.example"],
  forbidden: ["Déni de service"],
  reward: {
    type: "money",
    details: "",
    amounts: { critical: 1500, high: 800, medium: 200, low: 0 },
  },
  rules: ["Utiliser uniquement des comptes de test."],
};

export const STUDENT = {
  id: 2,
  username: "nour_t",
  public_name: "nour_t",
  display_name: "",
  initials: "NT",
  role: "student",
  email: "nour.t@universite.example",
  email_verified: true,
  bio: "",
  website: "",
};

export const programPage = (n = 2) => ({
  count: n,
  page: 1,
  pages: 1,
  page_size: 9,
  results: Array.from({ length: n }, (_, i) => ({
    ...PROGRAM,
    id: i + 1,
    slug: `programme-${i + 1}`,
    name: `Programme ${i + 1}`,
  })),
});
