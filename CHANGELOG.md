# Changelog

## Objectif 4 : finalisation du frontend et optimisation (novembre 2026)

### Phase 0 : audit
- Dépôt Git initialisé ; commit de référence « État de l'objectif 3 ».
- Audit au regard des 5 consignes : pages, états, accessibilité, bundle, code mort.

### Phase 1 : qualité du code
- ESLint 9 (flat config) avec `react`, `react-hooks`, `react-refresh`, `jsx-a11y` ; Prettier ;
  `eslint-config-prettier`. Scripts `lint`, `lint:fix`, `format`, `format:check`, `test:watch`.
- 49 problèmes ESLint corrigés (0 restant) : `autoFocus` retiré, `aria-invalid` mal placé...
- Pages chargées à la demande regroupées dans `src/routes/`.
- Backend : configuration `ruff` (`pyproject.toml`, `requirements-dev.txt`).
- `.gitattributes` : fins de ligne LF (Prettier, `start.sh` sous Windows).

### Phase 2 : pages et composants
- Composants `ui/` documentés : `Button`, `PageHeader`, `PageHero`, `Breadcrumbs`, `StatCard`,
  `SegmentedFilter`, `SearchField`, `TableScroll`, `Notice`.
- Composants partagés sortis des pages (`leaderboard/`, `badges/`, `account/`, `admin/`).
- `ErrorBoundary` globale et `errorElement` du routeur (écran d'erreur sans trace technique).
- Extension **Export du rapport en PDF** (`@media print` + `window.print()`).
- Tokens nommés pour toutes les couleurs, ombres et rayons en dur ; styles en ligne supprimés.
- Liens manquants ajoutés, hiérarchie des titres corrigée, meta description par page.

### Phase 3 : données dynamiques
- Pagination optionnelle de l'API (`?page=`) : programmes, rapports, utilisateurs, classement
  (+ `my_page`). 6 tests backend.
- `Pagination`, `useUrlFilters` (filtres et page dans l'URL), revalidation silencieuse au retour
  sur l'onglet (`useAsync`).
- Suspension d'un compte confirmée ; recherche de l'en-tête synchronisée avec l'URL.

### Phase 4 : UX/UI et accessibilité
- Animations CSS 150 à 250 ms (entrée de page, menu mobile, dialogues, toasts, statut),
  neutralisées par `prefers-reduced-motion` ; hook `usePresence` pour les sorties animées.
- Squelettes en forme de page ; cibles tactiles ≥ 44 px.
- Contrastes : anneau de focus 1,7:1 → 6,1:1, badges non obtenus 3,5:1 → 6,3:1.
- `Field` (libellé, aide et erreur reliés), menu utilisateur en bouton dépliant, Échap,
  dialogue `aria-describedby`, toasts d'erreur en `role="alert"`.
- Tests Vitest + Testing Library + axe-core (5 pages clés, composants, écran d'erreur).

### Phase 5 : performances
- `manualChunks` (react, router, icônes) ; `npm run analyze` (rollup-plugin-visualizer).
- Préchargement des pages au survol, focus ou toucher d'un lien.
- `robots.txt`, `manifest.webmanifest`, Open Graph, préchargement des polices 400 et 700.
- Rapports Lighthouse dans `docs/lighthouse/` (≥ 94 partout ; Accessibilité, Bonnes pratiques
  et SEO à 100).

### Corrections après relecture des captures
- Barre d'outils des programmes sur mobile : le filtre Toutes / Web / API ne s'empile plus
  verticalement (`.segmented` ne se comprime plus) ; sous 620 px, la recherche prend toute la
  ligne et le filtre passe dessous. Vérifié à 360, 390, 768 et 1024 px sur les 6 pages à filtre.
- Pagination : tri explicite des programmes (ordre de création, inchangé) et des rapports, plus
  d'`UnorderedObjectListWarning` ; test de non-régression (30 tests backend).

### Chargement des icônes par page
- Le bloc `icons` est retiré de `manualChunks` : chaque icône Lucide rejoint le chunk de la page
  qui l'utilise. React, React DOM et React Router forment un seul bloc `vendor` stable.
- Chunk d'entrée allégé (13,4 → 10,4 Ko gzip) : `AppLayout` (barre latérale) chargé à la demande,
  `PageLoader` et `utils/roles.js` séparés, préchargement déduit des routes d'`App.jsx`.
- Minification Terser, pas de polyfill `modulepreload`.
- JS chargé à l'ouverture : 84,51 → **76,75 Ko gzip** (objectif 3 : 78,35). Lighthouse mobile
  (médiane de 3 passages) : 94 sur Accueil, Programmes et Détail programme ; JS transféré par page
  −3 à −5 Ko. Rapports mobiles remplacés dans `docs/lighthouse/`.

### Phase 6 : tests navigateurs et livrable
- `docs/TESTS_NAVIGATEURS.md` (grille à cocher, partie automatisée remplie pour Chrome et Edge).
- `tools/navigateur/` : scripts de tests dans un vrai navigateur (pages, parcours, audit axe).
- README (section 7), DEMARRAGE et ce changelog.
