# Tests dans un vrai navigateur (Chrome ou Edge)

Petits scripts sans dépendance (WebSocket natif de Node ≥ 22) qui pilotent Chrome ou Edge
par le protocole DevTools. Ils ont servi à vérifier l'objectif 4 (voir
`docs/TESTS_NAVIGATEURS.md`).

| Script | Ce qu'il vérifie |
|---|---|
| `pages-par-role.mjs` | Les 21 pages des espaces étudiant, organisation et administration : un seul `h1`, un seul `<main>`, aucun état d'erreur, aucune erreur dans la console. |
| `parcours-complet.mjs` | 13 étapes de bout en bout **par l'interface** : contact, inscription, profil, rapport, commentaire, prise en charge, refus, contestation, arbitrage, publication d'un programme, suspension, validation, création de programme. Chaque résultat est vérifié sans recharger la page. |
| `audit-accessibilite.mjs` | axe-core (WCAG 2.1 A/AA + bonnes pratiques) sur 34 pages à 360 et 1440 px, et absence de défilement horizontal à 360, 768, 1024 et 1440 px. |
| `cibles-tactiles.mjs` | Éléments interactifs de moins de 44 px de haut à 360 px. |

## Lancer

```bash
# 1. Backend avec les données de démonstration, puis build servi par Vite
cd backend && python manage.py seed --reset && python manage.py runserver
cd frontend && npm run build && npm run preview          # http://localhost:4173

# 2. Un navigateur avec le port de débogage (Chrome, ou Edge avec CDP_PORT=9223)
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%\huntini-test about:blank

# 3. Un scénario
cd tools/navigateur
node cdp.mjs ./pages-par-role.mjs
node cdp.mjs ./audit-accessibilite.mjs
CDP_PORT=9223 node cdp.mjs ./parcours-complet.mjs   # dans Edge
```

`parcours-complet.mjs` **modifie les données** (nouveau compte, rapport, programme
publié...) : relancer `python manage.py seed --reset` ensuite. `audit-accessibilite.mjs`
utilise les identifiants du jeu de démonstration (rapport 6, programme 1...).
