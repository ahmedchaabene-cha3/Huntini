# Huntini : grille de tests navigateurs (objectif 4)

Légende : ✅ vérifié · ⬜ à vérifier par l'équipe · ⚠️ problème constaté (le décrire en note).

**Vérifié automatiquement** le 22/11/2026, sur le build de production (`npm run build && npm run preview`)
avec le backend Django et les données de démonstration, dans **Chrome 157** et **Edge 158**
(mode headless, Windows 11), avec les scripts de `tools/navigateur/` :

- 34 pages rendues (14 publiques et 20 des trois espaces connectés) : un seul `h1`, un seul `<main>`,
  aucun état d'erreur, aucune erreur dans la console ;
- 13 étapes de bout en bout par l'interface, chaque résultat affiché sans rechargement ;
- axe-core (WCAG 2.1 A et AA, bonnes pratiques) : **0 violation** à 360 et 1440 px ;
- aucun défilement horizontal de la page à 360, 768, 1024 et 1440 px ;
- cibles tactiles ≥ 44 px à 360 px ;
- export PDF d'un rapport (impression Chrome) : en-tête Huntini, métadonnées, étapes et chronologie,
  sans navigation ni boutons.

Ce qu'un test automatique ne voit pas reste à cocher à la main : rendu visuel fin, gestes
tactiles réels, lecteur d'écran, boîte d'impression native, Firefox et Safari (non installés sur
le poste de test).

---

## 1. Matrice navigateurs × largeurs

Pour chaque case : charger les pages des parcours ci-dessous, vérifier l'absence de
débordement horizontal, la lisibilité des tableaux (défilement horizontal ou colonnes masquées)
et le menu (burger sous 1020 px).

| Navigateur | 360 px (mobile) | 768 px (tablette) | 1024 px (portable) | 1440 px (bureau) |
|---|---|---|---|---|
| Chrome 157 (Windows) | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel |
| Edge 158 (Windows) | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel | ✅ auto · ⬜ visuel |
| Firefox (dernière version) | ⬜ | ⬜ | ⬜ | ⬜ |
| Safari macOS | ⬜ | ⬜ | ⬜ | ⬜ |
| Safari iOS (iPhone) | ⬜ | ⬜ (iPad) | — | — |
| Chrome Android | ⬜ | ⬜ | — | — |

« auto » = contrôles automatiques de la liste ci-dessus réussis à cette largeur.

---

## 2. Parcours clés par rôle

Comptes de démonstration, mot de passe `Huntini-demo-2026`.
Colonnes : **C** Chrome, **E** Edge, **F** Firefox, **S** Safari (macOS ou iOS).

### Visiteur

| Parcours | C | E | F | S |
|---|---|---|---|---|
| Accueil : démo animée du hero, chiffres, 3 programmes, barème | ✅ | ✅ | ⬜ | ⬜ |
| Programmes : recherche (en-tête et page), filtre Web/API, tri, pagination, « Effacer les filtres » | ✅ | ✅ | ⬜ | ⬜ |
| Détail d'un programme : périmètre, copie d'un domaine, bouton « Se connecter pour soumettre » | ✅ | ✅ | ⬜ | ⬜ |
| Classement, profil public d'un chercheur (fil d'Ariane, badges) | ✅ | ✅ | ⬜ | ⬜ |
| Contact : erreurs sous les champs, message envoyé | ✅ | ✅ | ⬜ | ⬜ |
| Inscription étudiant (domaine universitaire), redirection vers la vérification | ✅ | ✅ | ⬜ | ⬜ |
| Page inexistante : écran « Hors périmètre » | ✅ | ✅ | ⬜ | ⬜ |
| Menu mobile (< 1020 px) : ouverture/fermeture animée, Échap, fermeture à la navigation | ⬜ | ⬜ | ⬜ | ⬜ |

### Étudiant (`nour.t@universite.example`)

| Parcours | C | E | F | S |
|---|---|---|---|---|
| Tableau de bord : statistiques, rapports récents, classement | ✅ | ✅ | ⬜ | ⬜ |
| Soumission : vérification du périmètre en direct, brouillon restauré, pièce jointe (glisser-déposer) | ✅ (sans pièce jointe) | ✅ (sans pièce jointe) | ⬜ | ⬜ |
| Confirmation avant de quitter un formulaire commencé | ⬜ | ⬜ | ⬜ | ⬜ |
| Détail d'un rapport : commentaire ajouté sans rechargement | ✅ | ✅ | ⬜ | ⬜ |
| Contestation d'un refus | ✅ | ✅ | ⬜ | ⬜ |
| **Exporter en PDF** (boîte d'impression → « Enregistrer au format PDF ») | ✅ (PDF Chrome) | ⬜ | ⬜ | ⬜ |
| Mes rapports : filtres par statut, pagination ; Mes badges ; Profil (enregistrement) | ✅ | ✅ | ⬜ | ⬜ |

### Organisation (`contact@club-numerique.example`)

| Parcours | C | E | F | S |
|---|---|---|---|---|
| Tableau de bord, rapports reçus (filtres, pagination) | ✅ | ✅ | ⬜ | ⬜ |
| Qualification : prise en charge, refus confirmé, validation (points affichés) | ✅ | ✅ | ⬜ | ⬜ |
| Marquer une faille comme corrigée | ⬜ | ⬜ | ⬜ | ⬜ |
| Nouveau programme : brouillon ; envoi pour validation avec autorisation PDF | ✅ (brouillon) | ✅ (brouillon) | ⬜ | ⬜ |
| Statistiques d'un programme (barres) | ✅ | ✅ | ⬜ | ⬜ |

### Administration (`admin@huntini.example`)

| Parcours | C | E | F | S |
|---|---|---|---|---|
| Validation d'un programme (3 contrôles, confirmation) | ✅ | ✅ | ⬜ | ⬜ |
| Demander une correction (motif obligatoire) | ⬜ | ⬜ | ⬜ | ⬜ |
| Arbitrage d'un litige (rouvrir / maintenir) | ✅ (rouvrir) | ✅ (rouvrir) | ⬜ | ⬜ |
| Utilisateurs : recherche, filtre par rôle, suspension confirmée, réactivation | ✅ | ✅ | ⬜ | ⬜ |

---

## 3. Accessibilité manuelle

| Vérification | Résultat |
|---|---|
| Navigation complète au clavier (Tab / Maj+Tab), focus toujours visible | ⬜ |
| Lien « Aller au contenu » au premier Tab | ⬜ |
| Boîte de dialogue : focus sur « Annuler », Tab piégé, Échap ferme, focus rendu | ⬜ |
| Lecteur d'écran (NVDA + Firefox ou VoiceOver + Safari) : titres, toasts annoncés, erreurs de formulaire | ⬜ |
| Zoom navigateur 200 % sans perte de contenu | ⬜ |
| Réglage « réduire les animations » du système : aucune animation | ⬜ |
| Mode contraste élevé de Windows : focus visible | ⬜ |

## 4. Notes

_À compléter par l'équipe : navigateur, version, appareil, problème constaté, capture._
