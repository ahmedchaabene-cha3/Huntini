#!/usr/bin/env bash
#
# Huntini - script de demarrage
# Prepare et lance le backend Django (port 8000) et le frontend Vite (port 5173).
#
# Utilisation :
#   ./start.sh            Prepare si besoin, puis lance backend + frontend
#   ./start.sh --reset    Recree les donnees de demonstration (seed --reset)
#   ./start.sh --no-seed  Ne pas injecter les donnees de demonstration
#   ./start.sh --backend  Lancer uniquement le backend
#   ./start.sh --frontend Lancer uniquement le frontend
#
# Compatible Linux, macOS et Windows (Git Bash).
set -euo pipefail

# --- Emplacement du projet ----------------------------------------------------
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
VENV="$BACKEND/.venv"

# --- Options ------------------------------------------------------------------
RESET=0
SEED=1
RUN_BACKEND=1
RUN_FRONTEND=1
for arg in "$@"; do
  case "$arg" in
    --reset)    RESET=1 ;;
    --no-seed)  SEED=0 ;;
    --backend)  RUN_FRONTEND=0 ;;
    --frontend) RUN_BACKEND=0 ;;
    -h|--help)
      sed -n '3,13p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0 ;;
    *) echo "Option inconnue : $arg (voir --help)" >&2; exit 1 ;;
  esac
done

# --- Petites aides ------------------------------------------------------------
info() { printf '\033[1;36m==>\033[0m %s\n' "$1"; }
die()  { printf '\033[1;31mErreur :\033[0m %s\n' "$1" >&2; exit 1; }

# Chemin de l'executable python dans le venv (Windows : Scripts/, Unix : bin/)
venv_python() {
  if [ -x "$VENV/Scripts/python.exe" ]; then
    echo "$VENV/Scripts/python.exe"
  else
    echo "$VENV/bin/python"
  fi
}

# Choix de l'interpreteur python du systeme
pick_python() {
  if command -v python >/dev/null 2>&1; then echo python
  elif command -v python3 >/dev/null 2>&1; then echo python3
  else die "Python introuvable. Installez Python 3.11 ou plus."; fi
}

# --- Preparation du backend ---------------------------------------------------
setup_backend() {
  [ -d "$BACKEND" ] || die "Dossier backend introuvable : $BACKEND"
  local sys_py; sys_py="$(pick_python)"

  if [ ! -d "$VENV" ]; then
    info "Creation de l'environnement virtuel Python"
    "$sys_py" -m venv "$VENV"
    info "Installation des dependances Python"
    "$(venv_python)" -m pip install --quiet --upgrade pip
    "$(venv_python)" -m pip install --quiet -r "$BACKEND/requirements.txt"
  fi

  local py; py="$(venv_python)"
  info "Application des migrations"
  ( cd "$BACKEND" && "$py" manage.py migrate --noinput )

  if [ "$RESET" -eq 1 ]; then
    info "Reinitialisation des donnees de demonstration"
    ( cd "$BACKEND" && "$py" manage.py seed --reset )
  elif [ "$SEED" -eq 1 ]; then
    info "Donnees de demonstration"
    ( cd "$BACKEND" && "$py" manage.py seed )
  fi
}

# --- Preparation du frontend --------------------------------------------------
setup_frontend() {
  [ -d "$FRONTEND" ] || die "Dossier frontend introuvable : $FRONTEND"
  command -v npm >/dev/null 2>&1 || die "npm introuvable. Installez Node.js 18 ou plus."
  if [ ! -d "$FRONTEND/node_modules" ]; then
    info "Installation des dependances npm"
    ( cd "$FRONTEND" && npm install )
  fi
}

# --- Arret propre des deux processus ------------------------------------------
PIDS=()
cleanup() {
  info "Arret en cours..."
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" >/dev/null 2>&1 || true
  done
}
trap cleanup INT TERM EXIT

# --- Lancement ----------------------------------------------------------------
if [ "$RUN_BACKEND" -eq 1 ]; then
  setup_backend
fi
if [ "$RUN_FRONTEND" -eq 1 ]; then
  setup_frontend
fi

if [ "$RUN_BACKEND" -eq 1 ]; then
  info "Backend Django  -> http://localhost:8000"
  ( cd "$BACKEND" && "$(venv_python)" manage.py runserver ) &
  PIDS+=("$!")
fi
if [ "$RUN_FRONTEND" -eq 1 ]; then
  info "Frontend Vite   -> http://localhost:5173"
  ( cd "$FRONTEND" && npm run dev ) &
  PIDS+=("$!")
fi

info "Projet lance. Ouvrez http://localhost:5173  (Ctrl+C pour arreter)"
wait
