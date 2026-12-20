# Huntini

**Plateforme de bug bounty universitaire.** Huntini met en relation des étudiants en
cybersécurité et des organisations locales (clubs, associations, startups, services de
l'université) qui veulent faire tester leurs sites en toute légalité.

1. L'organisation publie un **programme** : périmètre, exclusions, règles et barème.
2. L'étudiant teste dans le périmètre et **signale une faille** avec une preuve.
3. L'organisation **qualifie le rapport**, des **points** sont crédités, puis la correction est suivie.

React · Django REST Framework · PostgreSQL / SQLite

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Démarrage rapide](#démarrage-rapide)
- [Configuration](#configuration)
- [Tests](#tests)
- [Sécurité](#sécurité)
- [Performances](#performances)
- [Architecture](#architecture)
- [API](#api)
- [Équipe](#équipe)

---

## Fonctionnalités

### Étudiants

- Inscription avec une **adresse universitaire** (domaines autorisés, lien de vérification signé valable 48 h). Seul un compte vérifié peut soumettre un rapport.
- Recherche et filtrage des programmes, page détail avec périmètre, règles, barème et activité.
- **Soumission de rapport** : URL testée, type OWASP, gravité, étapes, impact, preuve (PNG, JPG, PDF). Le périmètre est vérifié en direct pendant la saisie, puis **revérifié par le serveur**, seul juge.
- Brouillon conservé automatiquement, suivi du rapport et échanges avec l'organisation sur une même ligne de temps.
- **Contestation** d'un refus ou d'un doublon.
- **Profil** : études, compétences, portfolio, GitHub et LinkedIn ; le nom réel reste masqué sauf accord de l'étudiant.
- **Points** selon la gravité (100 / 50 / 20 / 5), **badges** avec progression, **classement** public et profil chercheur (le détail technique des failles reste privé).

### Organisations

- Création de programme : brouillon, envoi pour validation avec autorisation signée (PDF), corrections demandées.
- **Types de cible** : web, API, mobile, **embarqué** et **IA** (listes OWASP IoT et LLM pour ces deux derniers).
- **Sas** : pour les cibles mobiles, embarquées et IA, l'organisation dépose un fichier ou un accès de test sans ouvrir son réseau. L'étudiant vérifié le reçoit après avoir accepté la confidentialité ; chaque téléchargement est noté et l'accès peut être retiré.
- **Profil** affiché sur les programmes : type, ville, présentation, site web, LinkedIn et email de contact.
- File de rapports et qualification selon un workflow strict : Nouveau → En analyse → Validé / Refusé / Doublon → Corrigé. Toute autre transition est refusée par l'API.
- **Statistiques par programme** : rapports par statut, failles par gravité, types OWASP, délai moyen.

### Administration

- Validation des programmes (trois contrôles obligatoires avant publication). Un programme publié repasse en validation si sa cible, ses règles, son accès de test ou son autorisation change.
- Arbitrage des litiges : maintien de la décision ou réouverture du rapport.
- Gestion des utilisateurs : recherche, filtre par rôle, suspension, vérification manuelle.
- Back-office Django sur `/django-admin/`.

### Pour tous

- Site en **français** et en **anglais** (bouton FR / EN).
- **Récompenses** facultatives, choisies par l'organisation : attestation, cadeau ou prime de 200 à 2 000 dinars tunisiens (DT), avec des montants conseillés selon la gravité et le type d'organisation. L'offre est affichée avant les tests et figée à l'envoi du rapport ; le suivi va de « À verser » à « Reçue », avec signalement après 14 jours et arbitrage. Huntini ne manipule ni argent ni coordonnées bancaires.
- **Export d'un rapport en PDF** (feuille d'impression dédiée, sans dépendance).
- Guides pour débutants, page « Comment ça marche », formulaire de contact (avec un sujet dédié au signalement d'une faille de Huntini).
- Mot de passe oublié : lien à usage unique, réponse identique que le compte existe ou non.

---

## Démarrage rapide

Prérequis : **Python 3.11+**, **Node.js 18+** et, sous Windows, **Git Bash**.

```bash
./start.sh
```

Le script crée l'environnement virtuel, installe les dépendances, applique les migrations,
charge les données de démonstration, puis lance le backend (port 8000) et le frontend
(port 5173). Ouvrir **http://localhost:5173** ; **Ctrl+C** arrête tout. Les options
(`--backend`, `--frontend`, `--no-seed`, `--reset`) sont décrites par `./start.sh --help`.

<details>
<summary>Lancement manuel</summary>

```bash
# Backend (port 8000)
cd backend
python -m venv .venv
# Windows : .venv\Scripts\activate    macOS/Linux : source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed          # données de démonstration (--reset : recréer ; --update : ajouter récompenses et programmes récents à une base existante)
python manage.py runserver

# Frontend (port 5173), dans un second terminal
cd frontend
npm install
npm run dev
```

En développement, Vite relaie `/api` vers Django : le navigateur ne voit qu'une seule
origine, ce qui permet de garder les cookies de session en `SameSite=Lax`.

</details>

### Comptes de démonstration

Mot de passe commun : `Huntini-demo-2026` (la page Connexion propose aussi un bouton par rôle).

| Rôle | Email |
|---|---|
| Étudiant | `nour.t@universite.example` |
| Organisation | `contact@club-numerique.example` |
| Administrateur | `admin@huntini.example` |

En local, les emails (vérification, mot de passe oublié) s'affichent dans la console de Django.

---

## Configuration

Copier `backend/.env.example` en `backend/.env`. Sans ce fichier, le projet démarre en mode
développement avec SQLite.

| Variable | Rôle |
|---|---|
| `DJANGO_DEBUG`, `DJANGO_SECRET_KEY` | Mode et clé secrète (clé obligatoire en production) |
| `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS` | Hôtes et origines autorisés |
| `DJANGO_NUM_PROXIES` | Nombre de proxys devant Django (0 par défaut), pour que la limitation de débit voie la vraie adresse |
| `FRONTEND_URL` | Base des liens envoyés par email |
| `UNIVERSITY_EMAIL_DOMAINS` | Domaines acceptés pour les étudiants, sous-domaines inclus |
| `POSTGRES_*` | Active PostgreSQL à la place de SQLite |
| `EMAIL_BACKEND`, `EMAIL_HOST*`, `EMAIL_PORT`, `EMAIL_USE_TLS` | Envoi réel des emails par SMTP (console par défaut) |

**Domaines étudiants acceptés par défaut** : `supcom.tn`, `esprit.tn`, `ensi-uma.tn`,
`rnu.tn`, `ucar.tn`, `utm.tn`, `usf.tn`, ainsi que les deux domaines des comptes de
démonstration. Les sous-domaines sont acceptés : `ucar.tn` couvre `insat.ucar.tn`,
`ept.ucar.tn`, etc.

**PostgreSQL** : `docker compose up -d` démarre une base conforme aux valeurs de
`.env.example` ; décommenter les variables `POSTGRES_*`, puis `python manage.py migrate`.

---

## Tests

```bash
cd backend && python manage.py test    # API (environnement virtuel activé)
cd frontend && npm test                # interface
```

---

## Sécurité

Une plateforme de cybersécurité se doit d'être exemplaire :

| Risque | Protection |
|---|---|
| Injection SQL | ORM Django uniquement, aucune requête construite par concaténation. |
| XSS | Échappement React, aucun `dangerouslySetInnerHTML`. |
| CSRF | Jeton exigé sur **toute** requête non sûre, connexion et inscription comprises (`config/authentication.py`). |
| Sessions | Cookie HttpOnly, SameSite=Lax, Secure en production ; aucun jeton accessible au JavaScript. |
| IDOR | Contrôle d'accès sur chaque objet ; un rapport inaccessible renvoie 404. |
| Force brute | Limitation de débit sur connexion, inscription, contact et réinitialisation. |
| Énumération de comptes | Réponses identiques à la connexion et à la demande de réinitialisation. |
| Fichiers | Extension et taille contrôlées (10 Mo, 50 Mo pour un fichier du sas), **signature réelle du contenu vérifiée** (sauf `.bin` et `.img`, qui n'en ont pas), nom régénéré, stockage hors dossier public, téléchargement via une vue qui vérifie les permissions. |
| Mots de passe | 12 caractères minimum, mots de passe courants refusés. |

Une faille dans Huntini ? Utilisez le sujet dédié du formulaire de contact.

---

## Performances

Scores **Lighthouse** (Performance / Accessibilité / Bonnes pratiques / SEO), build de
production, mobile en 4G simulée :

| Page | Desktop | Mobile |
|---|---|---|
| Accueil | 100 / 100 / 100 / 100 | 94 / 100 / 100 / 100 |
| Programmes | 100 / 100 / 100 / 100 | 94 / 100 / 100 / 100 |
| Détail programme | 99 / 100 / 100 / 100 | 94 / 100 / 100 / 100 |

- Chaque page est chargée à la demande (`React.lazy`) et préchargée au survol ou au focus d'un lien.
- React et React Router sont isolés dans un bloc `vendor` (66 Ko gzip) qui reste en cache d'une version à l'autre ; le chunk d'entrée pèse 10 Ko gzip.
- Polices locales en WOFF2, aucune image lourde, pages vérifiées avec axe-core.

Rapports complets : [`docs/lighthouse/`](docs/lighthouse/).

---

## Architecture

| Couche | Choix |
|---|---|
| Frontend | React 18, Vite, React Router 6, CSS natif avec design tokens, icônes Lucide |
| Backend | Django 5, Django REST Framework, sessions Django (pas de JWT) |
| Base de données | PostgreSQL, SQLite en développement |

Volontairement léger : pas de Redux (hooks et deux contextes suffisent), pas de framework
CSS, pas de bibliothèque de graphiques (barres en CSS).

```
backend/
├── config/        réglages, URL, authentification CSRF, format d'erreur
├── accounts/      utilisateur à rôle, inscription, vérification, mots de passe
├── bounty/        programmes, rapports, commentaires, litiges
│   ├── scope.py       vérification du périmètre (fait foi)
│   ├── services.py    workflow, points, classement, badges
│   ├── validators.py  contrôle des fichiers téléversés
│   └── management/commands/seed.py
└── contact/       formulaire de contact
frontend/src/
├── pages/         public/, auth/, student/, org/, admin/
├── components/    ui/ (composants réutilisables), layout/, programs/, reports/…
├── services/      client HTTP (CSRF) et points d'entrée de l'API
├── context/       session utilisateur, notifications
├── i18n/          traduction : le texte français sert de clé, en.js contient l'anglais
├── utils/         constantes, formats, règles de saisie, périmètre
├── hooks/         useAsync, useForm, useUrlFilters, usePresence…
├── routes/        chargement à la demande et préchargement
└── styles/        design-tokens.css, global.css
docs/              rapports Lighthouse
tools/navigateur/  tests automatisés dans Chrome / Edge
```

---

## API

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/programs/?q=&kind=&order=&page=&page_size=` | Public |
| GET | `/api/programs/:slug/` | Public |
| POST | `/api/programs/:slug/reports/` | Étudiant vérifié |
| GET/POST | `/api/programs/:slug/access/` | Étudiant vérifié (sas : acceptation, accès de test) |
| GET | `/api/programs/:slug/file/` | Étudiant ayant accepté, organisation, administration |
| GET | `/api/reports/:id/` | Auteur, organisation du programme, administration |
| POST | `/api/reports/:id/transition/` | Organisation du programme, administration |
| POST | `/api/reports/:id/comments/` | Parties du rapport |
| POST | `/api/reports/:id/dispute/` | Auteur |
| POST | `/api/reports/:id/reward/` | Organisation, auteur ou administration selon l'action |
| GET | `/api/leaderboard/` | Public |
| GET/POST | `/api/org/programs/` | Organisation |
| POST | `/api/admin/programs/:id/` | Administration |
| POST | `/api/admin/disputes/:id/` | Administration |

Authentification sous `/api/auth/` : `register/`, `login/`, `logout/`, `me/`, `verify/`,
`password-reset/`.

---

## Équipe

- **Ahmed Chaabene**
- **Youssef Feki**
