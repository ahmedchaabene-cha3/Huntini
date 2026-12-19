# Huntini : plateforme de bug bounty universitaire

Projet Web, objectif 4 : finalisation du développement frontend et optimisation du site
(sur la base de l'objectif 3 : développement et intégration des fonctionnalités principales).
Groupe : Ahmed Chaabene, Youssef Feki.

> Changements de l'objectif 4 : [section 8](#8-objectif-4--finalisation-et-optimisation)
> et [CHANGELOG](CHANGELOG.md).

Huntini met en relation des étudiants en cybersécurité et des organisations locales
(clubs, associations, startups, services de l'université). L'organisation publie un
programme avec un périmètre et des règles ; l'étudiant signale une faille avec une
preuve ; l'organisation qualifie le rapport, attribue des points, puis suit la correction.

Ce dépôt traduit en code les livrables des objectifs 1 et 2 : sitemap (routes), prototypes
haute fidélité (pages et composants), charte graphique (`design-tokens.css` repris tel quel)
et pile technique (React + Django).

---

## 1. Lancer le projet

Prérequis : Python 3.11 ou plus, Node.js 18 ou plus, Git.

### Backend (Django, port 8000)

```bash
cd backend
python -m venv .venv
# Windows : .venv\Scripts\activate    macOS/Linux : source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed          # données de démonstration
python manage.py runserver
```

### Frontend (React + Vite, port 5173)

```bash
cd frontend
npm install
npm run dev
```

Ouvrir **http://localhost:5173**. En développement, Vite relaie `/api` vers Django :
le navigateur ne voit qu'une seule origine, ce qui garde les cookies de session en `SameSite=Lax`.

### Comptes de démonstration

Mot de passe commun : `Huntini-demo-2026` (la page Connexion propose aussi un bouton par rôle).

| Rôle | Email | Ce qu'on peut tester |
|---|---|---|
| Étudiant | `nour.t@universite.example` | tableau de bord, soumission, suivi, contestation, badges |
| Organisation | `contact@club-numerique.example` | file de rapports, qualification, programmes, statistiques |
| Administrateur | `admin@huntini.example` | validation des programmes, arbitrage des litiges, utilisateurs, back-office `/django-admin/` (via le port 8000) |

Les emails (vérification, mot de passe oublié) s'affichent dans la console de Django.
`python manage.py seed --reset` remet les données à zéro.

### PostgreSQL (facultatif)

SQLite est utilisé par défaut pour lancer le projet en une commande. Pour utiliser
PostgreSQL, la base retenue à l'objectif 2 :

```bash
docker compose up -d                 # ou une installation locale de PostgreSQL
cp backend/.env.example backend/.env # puis décommenter les variables POSTGRES_*
cd backend && python manage.py migrate && python manage.py seed
```

### Tests et qualité du code

```bash
cd backend  && python manage.py test   # 30 tests : périmètre, workflow, points, IDOR, CSRF, fichiers, pagination
cd backend  && pip install -r requirements-dev.txt && ruff check .   # analyse statique Python
cd frontend && npm test                # 22 tests Vitest : utilitaires, composants, accessibilité (axe-core) de 5 pages
cd frontend && npm run lint            # ESLint (dont jsx-a11y), 0 erreur et 0 avertissement exigés
cd frontend && npm run format:check    # Prettier (npm run format pour corriger)
cd frontend && npm run build           # build de production dans frontend/dist
cd frontend && npm run analyze         # carte du bundle : frontend/stats.html
```

Tests dans un vrai navigateur (Chrome ou Edge) : voir `tools/navigateur/README.md`
et la grille `docs/TESTS_NAVIGATEURS.md`.

---

## 2. Choix du framework

Les choix de l'objectif 2 sont conservés :

| Couche | Choix | Pourquoi |
|---|---|---|
| Frontend | **React 18 + Vite + React Router 6** | Les composants reprennent directement le HTML du prototype ; Vite démarre instantanément ; React échappe le contenu par défaut (protection XSS). |
| Backend | **Django 5 + Django REST Framework** | Comptes, permissions, CSRF, ORM et back-office intégrés : le framework qui fournit le plus de protections par défaut, critère décisif pour une plateforme de cybersécurité. |
| Base de données | **PostgreSQL** (SQLite en développement) | Données fortement liées ; une transaction change le statut d'un rapport et crédite les points en une seule opération. |
| Style | **CSS natif + design tokens** | Pas de framework CSS : `design-tokens.css` de la charte est importé tel quel, les classes du prototype (`.btn`, `.chip`, `.card`…) sont conservées. |
| Icônes | **Lucide** (`lucide-react`) | Bibliothèque déjà choisie dans la charte (licence ISC). |

Suivant le conseil « pas de surenchère technologique » : pas de Redux (les hooks React
et deux contextes suffisent), pas de JWT (sessions Django, révocables et inaccessibles au JavaScript),
pas de bibliothèque de graphiques (barres en CSS).

---

## 3. Fonctionnalités développées

### Version minimale (objectif 1)

- **Comptes et rôles** : inscription étudiant ou organisation, connexion, déconnexion, redirection selon le rôle.
- **Email universitaire** : les étudiants doivent utiliser un domaine autorisé ; lien de vérification signé (`django.core.signing`, 48 h). Sans vérification, la soumission est refusée par l'API.
- **Mot de passe oublié** : lien de réinitialisation à usage unique, réponse identique que le compte existe ou non.
- **Programmes** : liste publique avec recherche, filtre par type et tri ; page détail (périmètre, exclusions, règles, barème, activité).
- **Création de programme** par une organisation : brouillon, envoi pour validation avec autorisation signée (PDF), correction demandée.
- **Validation des programmes** par l'administration : trois contrôles obligatoires avant publication.
- **Soumission de rapport** : titre, URL testée, type OWASP, gravité estimée, étapes, impact, preuve (PNG, JPG, PDF).
- **Vérification automatique du périmètre** : en direct pendant la saisie, puis **refaite par le serveur**, seul juge.
- **Workflow de statuts** : Nouveau → En analyse → Validé / Refusé / Doublon → Corrigé. Toute autre transition est refusée par l'API.
- **Commentaires** entre étudiant et organisation, avec les changements de statut sur la même ligne de temps.
- **Points selon la gravité** (100 / 50 / 20 / 5), crédités dans la même transaction que la validation.
- **Classement** avec ex aequo et **profil public** (le détail technique des failles reste privé).
- **Litiges** : l'étudiant conteste un refus ou un doublon, l'administration maintient la décision ou rouvre le rapport.
- **Administration des utilisateurs** : recherche, filtre par rôle, suspension, vérification manuelle.
- **Contact** : formulaire enregistré en base, avec un sujet dédié au signalement d'une faille de Huntini.

### Extensions réalisées

- **Badges** (première faille, faille critique, 5 et 10 failles, correction suivie) avec progression.
- **Statistiques par programme** : rapports par statut, failles par gravité, types OWASP, délai moyen.
- **Guides pour débutants** : trois fiches dépliables.
- **Export d'un rapport en PDF** (objectif 4) : feuille d'impression dédiée et `window.print()`.

### Pages (routes du sitemap de l'objectif 2)

| Zone | Routes |
|---|---|
| Publique | `/`, `/programmes`, `/programmes/:slug`, `/classement`, `/chercheurs/:pseudo`, `/comment-ca-marche`, `/guides`, `/a-propos`, `/contact`, `/mentions-legales`, `/connexion`, `/inscription`, `/inscription/verification`, `/mot-de-passe-oublie` |
| Étudiant | `/etudiant`, `/programmes/:slug/rapport`, `/etudiant/rapports`, `/etudiant/rapports/:id`, `/etudiant/profil`, `/etudiant/badges` |
| Organisation | `/organisation`, `/organisation/programmes`, `/organisation/programmes/nouveau`, `/organisation/programmes/:id`, `/organisation/programmes/:id/stats`, `/organisation/rapports`, `/organisation/rapports/:id`, `/organisation/profil` |
| Administration | `/administration`, `/administration/programmes`, `/administration/programmes/:id`, `/administration/litiges`, `/administration/litiges/:id`, `/administration/utilisateurs` |

Toutes les pages dynamiques lisent et écrivent leurs données via l'API ; aucune donnée n'est codée en dur côté frontend.

---

## 4. Améliorations UX/UI par rapport au prototype

Le rendu reste fidèle aux maquettes haute fidélité (mêmes couleurs, typographies,
composants, grilles et points de rupture 1020 px / 620 px). Les ajouts portent sur
l'accessibilité, les états des écrans, les cibles tactiles et le retour d'action,
pour une direction visuelle assumée plutôt qu'un rendu générique :

- **Accueil** : la démo du hero s'anime (commande tapée, statuts qui progressent jusqu'aux points), chiffres réels de la plateforme, appel à l'action final.
- **Retour d'action** : notifications (toasts) annoncées aux lecteurs d'écran, boutons avec état de chargement, confirmation avant toute décision irréversible (refus, doublon, validation, publication, arbitrage).
- **États** : squelettes de chargement, états vides avec action, page 404, erreurs réseau avec bouton Réessayer.
- **Formulaires** : erreurs sous chaque champ (reliées par `aria-describedby`, focus sur le premier champ en erreur), compteurs de caractères, force du mot de passe, bouton afficher/masquer, dépôt de fichier par glisser-déposer avec contrôle du type et de la taille avant envoi.
- **Soumission de rapport** : le domaine saisi est surligné dans la liste du périmètre, le barème met en avant la gravité choisie, brouillon conservé automatiquement, confirmation avant de quitter un formulaire commencé.
- **Navigation** : en-tête collant, menu mobile accessible (`aria-expanded`), menu utilisateur, raccourci `/` pour la recherche, fil d'Ariane, filtres synchronisés avec l'URL (partageables), lignes de tableau entièrement cliquables.
- **Accessibilité** : lien « Aller au contenu », focus déplacé sur le contenu à chaque changement de page, titre d'onglet par page, cibles tactiles de 44 px sur mobile, `prefers-reduced-motion` respecté, contrastes de la charte (AA) conservés.
- **Performance** : chaque page est chargée à la demande (`React.lazy`), polices locales en WOFF2 avec `font-display: swap`, aucune image lourde.

---

## 5. Sécurité

| Risque | Protection mise en place |
|---|---|
| Injection SQL | ORM Django uniquement, aucune requête construite par concaténation. |
| XSS | Échappement React, aucun `dangerouslySetInnerHTML`. |
| CSRF | Jeton CSRF exigé sur **toute** requête non sûre, y compris connexion et inscription (`config/authentication.py`, DRF ne le fait par défaut que pour les utilisateurs connectés). |
| Sessions | Cookie HttpOnly, SameSite=Lax, Secure en production ; aucun jeton accessible au JavaScript. |
| IDOR / contrôle d'accès | Vérification sur chaque objet ; un rapport inaccessible renvoie 404 (son existence n'est pas confirmée). |
| Force brute | Limitation de débit sur connexion, inscription, contact et réinitialisation. |
| Énumération de comptes | Message d'erreur identique à la connexion et à la demande de réinitialisation. |
| Fichiers malveillants | Extension autorisée, taille limitée à 10 Mo, **signature réelle du contenu vérifiée**, nom régénéré, stockage hors dossier public, téléchargement uniquement via une vue qui vérifie les permissions. |
| Mots de passe | Validateurs Django (12 caractères minimum, mots de passe courants refusés). |

---

## 6. Organisation du code

```
huntini/
├── backend/                     Django + DRF
│   ├── config/                  réglages, URL, authentification CSRF, format d'erreur
│   ├── accounts/                utilisateur à rôle, inscription, vérification, mots de passe
│   ├── bounty/                  programmes, rapports, commentaires, litiges
│   │   ├── constants.py         barème, statuts, transitions, OWASP, badges
│   │   ├── scope.py             vérification du périmètre (fait foi)
│   │   ├── services.py          workflow, points, classement, badges
│   │   ├── validators.py        contrôle des fichiers téléversés
│   │   ├── management/commands/seed.py   données de démonstration
│   │   └── tests.py
│   └── contact/                 formulaire de contact
└── frontend/                    React + Vite
    └── src/
        ├── styles/              design-tokens.css (charte) + global.css
        ├── services/            client HTTP (CSRF) et points d'entrée de l'API
        ├── context/             session utilisateur, notifications
        ├── hooks/               useAsync, useForm, useDocumentTitle, useUrlFilters, usePresence
        ├── routes/              pages chargées à la demande (React.lazy) et préchargement
        ├── components/          layout/, ui/, programs/, reports/, leaderboard/, badges/, account/, admin/
        ├── pages/               public/, auth/, student/, org/, admin/
        ├── test/                tests de composants et d'accessibilité (Vitest, Testing Library, axe-core)
        └── utils/               constantes, périmètre, formats, pagination (+ tests)
docs/                            grille de tests navigateurs, rapports Lighthouse
tools/navigateur/                tests dans Chrome / Edge (pages, parcours, audit axe)
```

Conventions : composants React en PascalCase, un dossier de pages par rôle, une seule
source pour les URL de l'API (`services/endpoints.js`), commentaires en français.

### Principaux points d'entrée de l'API

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/programs/?q=&kind=&order=&page=&page_size=` | Public (pagination optionnelle) |
| GET | `/api/programs/:slug/` | Public |
| POST | `/api/programs/:slug/reports/` | Étudiant vérifié |
| GET | `/api/reports/:id/` | Auteur, organisation du programme, administration |
| POST | `/api/reports/:id/transition/` | Organisation du programme |
| POST | `/api/reports/:id/comments/` | Parties du rapport |
| POST | `/api/reports/:id/dispute/` | Auteur |
| GET | `/api/leaderboard/` | Public |
| GET/POST | `/api/org/programs/` | Organisation |
| POST | `/api/admin/programs/:id/` | Administration |
| POST | `/api/admin/disputes/:id/` | Administration |

---

## 7. Travail en équipe

Proposition de flux Git pour la suite : une branche par fonctionnalité
(`feature/soumission-rapport`, `feature/qualification`…), des commits courts au présent
(« Ajoute la vérification du périmètre côté serveur »), une pull request relue par
l'autre membre avant fusion dans `main`, et le suivi des tâches dans GitHub Projects.

---

## 8. Objectif 4 : finalisation et optimisation

Objectif : faire passer Huntini d'un prototype fonctionnel à une version quasi finale, sans
surenchère technologique (pas de Redux, de framework CSS ni de bibliothèque de graphiques ;
transitions CSS plutôt que framer-motion). Les dépendances ajoutées sont toutes des outils de
développement : ESLint, Prettier, Testing Library, jsdom, axe-core, rollup-plugin-visualizer
(et ruff côté Python). Chaque phase a fait l'objet d'un commit (`git log`).

### 8.1 Finalisation des pages et composants

- **Sitemap complet** : les 34 routes sont présentes, chargées à la demande et reliées entre elles.
  Liens ajoutés : fil d'Ariane du profil chercheur, statistiques depuis l'éditeur de programme, page
  publique depuis la revue d'administration, « Voir ma position » dans le classement.
- **Composants réutilisables** dans `components/ui/`, chacun documenté par un commentaire
  d'en-tête (rôle et props) : `Button` (état de chargement, `aria-busy`), `PageHeader` / `PageHero`,
  `Breadcrumbs`, `StatCard`, `SegmentedFilter`, `SearchField`, `TableScroll`, `Notice`,
  `Pagination`, `ConfirmDialog`. Les composants partagés qui vivaient dans des pages ont rejoint
  `components/` (classement, badges, formulaires de profil, tableaux d'administration).
- **Gestion des erreurs** : `ErrorBoundary` globale et `errorElement` sur le routeur. Une erreur
  JavaScript affiche un écran dans la charte (« Réessayer », « Retour à l'accueil »), sans trace
  technique, au lieu d'un écran blanc. Un chunk introuvable (connexion perdue, nouvelle version)
  a son propre message.
- **Charte graphique** : 25 tokens nommés à partir de nuances déjà utilisées (aucune nouvelle couleur).
  Toutes les couleurs, ombres et rayons en dur de `global.css` passent par les tokens ; les
  espacements multiples de la grille de 4 px aussi. 87 styles en ligne remplacés par des classes
  (seules restent les largeurs calculées à partir des données : barres, progression).
  Quelques ajustements optiques hors grille du prototype (2, 6, 10, 14 px) sont conservés
  volontairement.
- **Extension « Export du rapport en PDF »** (prévue à l'objectif 1) : bouton « Exporter en PDF »
  sur le détail d'un rapport (étudiant, organisation, administration). Une feuille `@media print`
  imprime un en-tête Huntini, une mention de confidentialité, les métadonnées, les étapes,
  l'impact et la chronologie, sans navigation ni boutons ; `window.print()` ouvre la boîte
  « Enregistrer au format PDF ». Aucune dépendance ajoutée.

### 8.2 Gestion dynamique des données

- Les opérations ont été vérifiées de bout en bout **par l'interface**, dans Chrome et Edge
  (`tools/navigateur/parcours-complet.mjs`, 13 étapes) :
  - affichage (listes et détails) ;
  - création : inscription, programme, rapport, commentaire, contestation, contact ;
  - mise à jour : profil, statut d'un rapport, validation d'un programme, arbitrage, suspension.
  Chaque résultat s'affiche sans recharger la page.
- **Pagination** des listes qui peuvent grandir (programmes, rapports étudiant et organisation,
  utilisateurs, classement). Côté API, elle est optionnelle (`?page=`, `page_size`) : les
  tableaux de bord et le test existant qui attendent une liste ne changent pas, et un numéro
  de page hors limites renvoie la dernière page. Côté interface, filtres et page sont dans l'URL
  (`useUrlFilters`), donc les liens sont partageables et le bouton Retour fonctionne.
- **Données à jour** : `useAsync` recharge en silence le détail d'un rapport, les listes de rapports
  et les tableaux de bord quand l'onglet redevient visible ; on voit ainsi l'action de l'autre
  partie (statut, commentaire). La recherche de l'en-tête suit l'URL. La suspension d'un compte
  demande une confirmation.

### 8.3 UX/UI et accessibilité

- **Animations légères** (CSS, tokens `--dur-fast` / `--dur-base` / `--dur-slow`, 150 à 250 ms) :
  entrée de page, menu mobile animé à l'ouverture **et** à la fermeture, boîtes de dialogue et
  toasts (sortie animée via le hook `usePresence`), survol des cartes, changement de statut d'un
  rapport. Tout est neutralisé par `prefers-reduced-motion`.
- **États** : squelettes en forme de page (cartes, tableaux, statistiques, page de détail), annoncés
  une fois aux lecteurs d'écran ; états vides avec action ; erreurs avec « Réessayer » ; boutons
  désactivés pendant l'envoi.
- **Responsive** : aucun défilement horizontal à 360, 768, 1024 et 1440 px (vérifié sur 34 pages) ;
  tableaux dans une région défilante accessible au clavier ; cibles tactiles ≥ 44 px sur mobile
  et écrans tactiles.
- **Accessibilité (WCAG 2.1 AA)** :
  - un seul `h1` par page et hiérarchie des titres corrigée ;
  - landmarks nommés (navigation principale, latérale, pied de page) ;
  - menu utilisateur en bouton dépliant au lieu d'un faux `role="menu"`, Échap sur les menus ;
  - libellés reliés (aide et erreur par `aria-describedby`), toasts d'erreur en `role="alert"` ;
  - **contrastes recalculés** : l'anneau de focus passe de 1,7:1 à 6,1:1 (10:1 sur fond
    sombre), le texte des badges non obtenus de 3,5:1 à 6,3:1 ; tous les autres couples
    texte/fond de la charte dépassent 4,5:1.
  - **Résultat : 0 violation axe-core** sur 34 pages à 360 et 1440 px, dans Chrome et dans Edge.

### 8.4 Performances et qualité du code

- `vite.config.js` : `manualChunks` regroupe React, React DOM et React Router dans un bloc
  `vendor` stable (66,39 Ko gzip), gardé en cache d'une version à l'autre. Les icônes Lucide
  n'ont pas de bloc à elles : importées une par une, chacune rejoint le chunk de la page qui
  l'utilise (ou un petit chunk partagé), et une page ne télécharge que ses icônes.
- **Chunk d'entrée allégé** (13,4 → 10,4 Ko gzip) : le layout des espaces connectés (barre
  latérale et ses 11 icônes) est chargé à la demande, `PageLoader` et les constantes de rôles sont
  sortis de modules plus gros, la table de préchargement est déduite des routes d'`App.jsx` au
  lieu d'être recopiée. Minification Terser (≈ 2 Ko gzip de moins qu'esbuild) ; pas de polyfill
  `modulepreload` (inutile pour les navigateurs ciblés).
- **Préchargement** du chunk d'une page au survol, au focus clavier ou au toucher d'un lien interne
  (un seul écouteur délégué ; désactivé en mode « économie de données »).
- Polices 400 et 700 préchargées (chemins réécrits par Vite au build), favicon SVG minifié
  (350 octets), `robots.txt`, `manifest.webmanifest`, balises Open Graph, `meta description`
  propre à chaque page (via `useDocumentTitle`).
- Mémoïsation : pas de `useMemo`/`useCallback` ajoutés sans mesure. Les listes sont paginées
  (9 à 20 éléments), donc aucun re-rendu coûteux n'a été mesuré.
- **ESLint** (flat config, dont `jsx-a11y`) et **Prettier** installés et configurés, **ruff** côté
  backend.

#### Avant / après

| Indicateur | Objectif 3 | Objectif 4 |
|---|---|---|
| JS initial (gzip) | 78,35 Ko en 1 chunk (243,65 Ko brut) | **76,74 Ko** en 2 chunks : vendor 66,39 · app 10,35 (236,59 Ko brut) |
| JS invalidé à chaque nouvelle version (gzip) | 78,35 Ko | 10,35 Ko + chunks des pages modifiées |
| JS transféré par page, mobile (Lighthouse) | 85,1 à 88,8 Ko, 7 à 9 requêtes | 91,5 à 91,8 Ko, 12 à 15 requêtes |
| CSS (gzip) | 7,95 Ko | 9,81 Ko (impression, pagination, animations, utilitaires) |
| ESLint | non installé (1re analyse : 12 erreurs, 37 avertissements) | 0 erreur, 0 avertissement |
| Prettier | absent | `format:check` OK |
| Tests backend / frontend | 23 / 5 | 30 / 22 (dont axe-core sur 5 pages) |
| Violations axe (34 pages, Chrome) | non mesuré | 0 |
| Styles en ligne statiques / couleurs en dur | 87 / 37 | 0 / 0 |

Le JS chargé à l'ouverture baisse de 1,6 Ko gzip (−2 %) malgré les nouveautés (pagination,
préchargement, gestion d'erreurs, dialogues animés), et 87 % de ce JavaScript (le bloc `vendor`)
reste en cache d'une version à l'autre. En revanche, une page complète (entrée + sa page + ses
composants et icônes) transfère encore 3 à 6 Ko de plus qu'à l'objectif 3, en plus de requêtes :
c'est le coût des fonctionnalités ajoutées et du découpage fin (HTTP/2 rend ces petites requêtes
peu coûteuses ; le préchargement au survol les anticipe lors de la navigation).

**Lighthouse 12** (build servi par `vite preview`, backend lancé, même machine, mêmes conditions ;
mobile = 4G simulée). Scores Performance / Accessibilité / Bonnes pratiques / SEO :

| Page | Objectif 3 | Objectif 4 |
|---|---|---|
| Accueil, desktop | 100 / 100 / 100 / 91 | 100 / 100 / 100 / 100 |
| Accueil, mobile | 96 / 100 / 100 / 91 | 94 / 100 / 100 / 100 |
| Programmes, desktop | 100 / 98 / 100 / 91 | 100 / 100 / 100 / 100 |
| Programmes, mobile | 96 / 98 / 100 / 91 | 94 / 100 / 100 / 100 |
| Détail programme, desktop | 95 / 100 / 100 / 91 | 99 / 100 / 100 / 100 |
| Détail programme, mobile | **75** / 100 / 100 / 91 | **94** / 100 / 100 / 100 |

Rapports HTML : `docs/lighthouse/`. Gains principaux : SEO (le `robots.txt` manquant renvoyait la
page HTML de la SPA), CLS du détail programme (0,47 → 0 en mobile grâce au squelette en forme de
page), ordre des titres. Les 2 points de moins en Performance mobile sur l'Accueil et
Programmes restent dans la variance de Lighthouse ; le LCP mobile (≈ 2,9 s) est celui d'une
application rendue côté client, qui attend la réponse de l'API.

Mesures mobiles refaites après le chargement des icônes par page (3 passages par page, rapport
médian dans `docs/lighthouse/`) : Performance 94 sur les trois pages (détail programme 94 à 95),
FCP 1,7 → 1,6 s, LCP inchangé (2,9 s), TBT ≤ 30 ms, CLS 0. Le gain se voit sur le JS transféré
(−3 à −5 Ko par page) plus que sur le score, déjà limité par le LCP.

Pour relancer la mesure : `npm run build && npm run preview` (backend lancé), puis
`npx lighthouse http://localhost:4173 --preset=desktop` (sans `--preset` pour le mobile), ou
l'onglet Lighthouse des DevTools de Chrome en navigation privée.

#### Nouvelles commandes

| Commande (dans `frontend/`) | Rôle |
|---|---|
| `npm run lint` / `npm run lint:fix` | ESLint (0 avertissement toléré) / correction automatique |
| `npm run format` / `npm run format:check` | Prettier : formater / vérifier |
| `npm test` / `npm run test:watch` | Vitest (une fois / en continu) |
| `npm run analyze` | build + carte du bundle `stats.html` |
| `ruff check .` (dans `backend/`) | analyse statique Python (`requirements-dev.txt`) |

### 8.5 Répartition des rôles

_À compléter par l'équipe._

| Membre | Rôle principal | Contributions à l'objectif 4 |
|---|---|---|
| Ahmed Chaabene | … | … |
| Youssef Feki | … | … |

Organisation du travail (branches, revues, outils de suivi) : …
