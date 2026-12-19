# Démarrage rapide de Huntini

Ce guide explique comment lancer le projet en une seule commande grâce au
script `start.sh`. Pour la description complète du projet, voir `README.md`.

---

## 1. Prérequis

- **Python** 3.11 ou plus
- **Node.js** 18 ou plus (fournit `npm`)
- **Git Bash** sous Windows (le script est un script shell `bash`)

Vérification rapide :

```bash
python --version   # ou python3 --version
node --version
```

---

## 2. Lancer avec le script

Depuis la racine du dépôt :

```bash
./start.sh
```

Le script s'occupe de tout, automatiquement :

1. crée l'environnement virtuel Python (`backend/.venv`) au premier lancement ;
2. installe les dépendances Python (`requirements.txt`) et npm (`package.json`) ;
3. applique les migrations de la base ;
4. injecte les données de démonstration (`seed`) ;
5. démarre le **backend Django** sur `http://localhost:8000` ;
6. démarre le **frontend Vite** sur `http://localhost:5173`.

Ouvrir ensuite **http://localhost:5173**.
Appuyer sur **Ctrl+C** pour tout arrêter proprement.

> Sous Windows, si `./start.sh` ne se lance pas, ouvrir **Git Bash** dans le
> dossier et exécuter `bash start.sh`.

### Rendre le script exécutable (Linux / macOS, une seule fois)

```bash
chmod +x start.sh
```

---

## 3. Options du script

| Commande | Effet |
|---|---|
| `./start.sh` | Prépare si besoin, puis lance backend + frontend |
| `./start.sh --reset` | Remet les données de démonstration à zéro (`seed --reset`) |
| `./start.sh --no-seed` | Démarre sans injecter les données de démonstration |
| `./start.sh --backend` | Lance uniquement le backend (port 8000) |
| `./start.sh --frontend` | Lance uniquement le frontend (port 5173) |
| `./start.sh --help` | Affiche l'aide |

Les lancements suivants sont plus rapides : l'environnement virtuel et les
`node_modules` ne sont réinstallés que s'ils sont absents.

---

## 4. Comptes de démonstration

Mot de passe commun : **`Huntini-demo-2026`**
(la page Connexion propose aussi un bouton par rôle).

| Rôle | Email |
|---|---|
| Étudiant | `nour.t@universite.example` |
| Organisation | `contact@club-numerique.example` |
| Administrateur | `admin@huntini.example` |

Les emails (vérification, mot de passe oublié) s'affichent dans la console de
Django. Le back-office est accessible sur `http://localhost:8000/django-admin/`.

---

## 5. PostgreSQL (facultatif)

SQLite est utilisé par défaut. Pour passer à PostgreSQL :

```bash
docker compose up -d                   # démarre une base conforme
cp backend/.env.example backend/.env   # puis décommenter les variables POSTGRES_*
./start.sh
```

---

## 6. Tests et qualité du code

```bash
cd backend  && .venv/bin/python manage.py test   # Windows : .venv/Scripts/python manage.py test (30 tests)
cd frontend && npm test                          # tests Vitest (22 tests, dont accessibilité)
cd frontend && npm run lint                      # ESLint
cd frontend && npm run format:check              # Prettier
cd frontend && npm run build                     # build de production
```

Tests dans Chrome ou Edge : `tools/navigateur/README.md`.

## 7. En cas de problème

| Symptôme | Solution |
|---|---|
| `Python introuvable` | Installer Python 3.11+ et le rendre accessible dans le `PATH`. |
| `npm introuvable` | Installer Node.js 18+ (inclut `npm`). |
| `Permission denied: ./start.sh` | `chmod +x start.sh`, ou lancer `bash start.sh`. |
| Adresse email refusée à l'inscription étudiante | Le domaine doit figurer dans `UNIVERSITY_EMAIL_DOMAINS` (`backend/.env`), puis recharger la page d'inscription. |
| Port 8000 ou 5173 occupé | Arrêter le programme qui l'utilise, ou relancer. |
| Repartir de zéro | Supprimer `backend/.venv`, `backend/db.sqlite3` et `frontend/node_modules`, puis relancer `./start.sh`. |
