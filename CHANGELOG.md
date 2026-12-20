# Changelog

Les changements notables de Huntini sont consignés ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [Non publié]

### Ajouté
- Profil étudiant : prénom et nom (masqués par défaut), établissement, filière, niveau d'études,
  compétences, GitHub et LinkedIn, affichés sur la page publique du chercheur.
- Profil organisation : type, ville, personne à contacter (visible par l'administration seulement),
  email de contact et LinkedIn ; encadré « À propos de l'organisation » sur la page d'un programme.
- Récompenses par programme (attestation, cadeau ou prime de 200 à 2 000 DT), montants
  conseillés selon le type d'organisation, pictogrammes et suivi du versement.
- Bandeau défilant sur l'accueil : écoles (logos) et partenaires.
- Site en français ou en anglais (bouton EN / FR) ; les textes saisis par les utilisateurs ne sont
  pas traduits.
- Programmes « Embarqué » et « IA » : cibles nommées, listes OWASP IoT et LLM.
- Sas sécurisé : l'organisation dépose un fichier ou un accès de test ; l'étudiant vérifié le
  récupère après un engagement de confidentialité. Registre des retraits, accès révocable.
- Avatars « Hunter » : huit personnages pour les utilisateurs, huit bâtiments et machines pour les
  organisations.
- Page « À propos » racontée par Hunter.
- Correction : après l'inscription, la page de vérification de l'email s'affiche bien.
- Page « Apprendre avec Hunter » (Huntini Academy), en développement : cours prévus, sponsor
  pédagogique envisagé et partenaires e-learning.
- Hunter, la mascotte antenne : animée sur l'accueil, présente sur quelques pages (dépôt et
  validation d'un rapport, « Comment ça marche », recherche sans résultat, page introuvable).

### Corrigé
- Le fond de la boîte de confirmation couvre toute la page.
- Le portfolio d'un étudiant et le site d'une organisation étaient enregistrés sans être affichés.

## [1.1.0] - 2026-12-19

### Ajouté
- Inscription étudiante ouverte aux écoles d'ingénieurs tunisiennes : `supcom.tn`, `esprit.tn`,
  `ensi-uma.tn` et les domaines universitaires `rnu.tn`, `ucar.tn`, `utm.tn`, `usf.tn`
  (sous-domaines inclus).

### Modifié
- README réorganisé autour du produit (fonctionnalités par rôle, configuration, sécurité,
  performances, API) ; DEMARRAGE et changelog mis à jour.

### Supprimé
- Version Word du rapport de captures, doublon du PDF.

## [1.0.0] - 2026-11

### Ajouté
- **Export d'un rapport en PDF** : feuille `@media print` (en-tête, mention de confidentialité,
  métadonnées, étapes, impact, chronologie) et `window.print()`, sans dépendance.
- **Pagination** optionnelle de l'API (`?page=`, `page_size`) pour les programmes, rapports,
  utilisateurs et classement (+ `my_page`) ; composant `Pagination` et hook `useUrlFilters`
  (filtres et page dans l'URL, liens partageables).
- Revalidation silencieuse des données au retour sur l'onglet (`useAsync`).
- `ErrorBoundary` globale et `errorElement` du routeur : écran d'erreur sans trace technique,
  message dédié pour un chunk introuvable.
- Composants `ui/` réutilisables et documentés : `Button`, `PageHeader`, `PageHero`,
  `Breadcrumbs`, `StatCard`, `SegmentedFilter`, `SearchField`, `TableScroll`, `Notice`,
  `ConfirmDialog`.
- Animations CSS légères (150 à 250 ms), neutralisées par `prefers-reduced-motion` ; hook
  `usePresence` pour les sorties animées.
- Préchargement des pages au survol, au focus ou au toucher d'un lien.
- `robots.txt`, `manifest.webmanifest`, balises Open Graph, meta description par page.
- Outillage : ESLint 9 (`react`, `react-hooks`, `jsx-a11y`), Prettier, ruff, Vitest +
  Testing Library + axe-core, `npm run analyze`.
- Tests : 30 tests backend, 22 tests frontend ; scripts de tests dans Chrome et Edge
  (`tools/navigateur/`) et grille `docs/TESTS_NAVIGATEURS.md`.
- Script `start.sh` et guide `DEMARRAGE.md`.

### Modifié
- Découpage du bundle : React, React DOM et React Router dans un bloc `vendor` stable ; chaque
  icône Lucide rejoint le chunk de la page qui l'utilise.
- Chunk d'entrée allégé (13,4 → 10,4 Ko gzip) : barre latérale chargée à la demande,
  minification Terser. JS chargé à l'ouverture : 76,75 Ko gzip.
- Couleurs, ombres et rayons en dur remplacés par des tokens nommés ; styles en ligne supprimés.
- Composants partagés sortis des pages (`leaderboard/`, `badges/`, `account/`, `admin/`).
- Accessibilité : contrastes renforcés (anneau de focus 6,1:1), libellés, aides et erreurs
  reliés, menu utilisateur en bouton dépliant, cibles tactiles ≥ 44 px ; 0 violation axe-core.
- Suspension d'un compte soumise à confirmation ; recherche de l'en-tête synchronisée avec l'URL.
- `.gitattributes` : fins de ligne LF.

### Corrigé
- 49 problèmes ESLint (0 restant).
- Hiérarchie des titres et liens manquants entre pages.
- Barre d'outils des programmes sur mobile : le filtre ne s'empile plus verticalement ; sous
  620 px, la recherche prend toute la ligne.
- Pagination : tri explicite des programmes et des rapports (plus
  d'`UnorderedObjectListWarning`), avec test de non-régression.

### Performances
- Lighthouse mobile (médiane de 3 passages) : 94 en Performance sur l'Accueil, les Programmes
  et le Détail programme ; 100 en Accessibilité, Bonnes pratiques et SEO. Rapports dans
  `docs/lighthouse/`.
