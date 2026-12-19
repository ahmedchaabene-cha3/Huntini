// Prechargement des pages : quand l'utilisateur survole, touche ou atteint au clavier un lien
// interne, le chunk de la page cible est telecharge. Au clic, la page s'affiche sans attente.
import { useEffect } from "react";
import { matchRoutes } from "react-router-dom";
import { loaders } from "./loaders";
import { pages } from "./pages";

// Composant lazy -> nom de son loader (pages.Home -> "Home").
const names = new Map(Object.entries(pages).map(([name, component]) => [component, name]));
let routes = [];
const done = new Set();

/** Routes de l'application (App.jsx) : seule source des chemins, pas de table a dupliquer. */
export function setPrefetchRoutes(list) {
  routes = list;
}

/** Noms des pages lazy d'un element, y compris sous une enveloppe (<GuestOnly><Login/>). */
function lazyNames(element, out) {
  if (!element || typeof element !== "object") return out;
  const name = names.get(element.type);
  if (name) out.push(name);
  else lazyNames(element.props?.children, out);
  return out;
}

/**
 * Telecharge les chunks de la page correspondant a `pathname` (une seule fois chacun),
 * ainsi que ceux des layouts traverses (barre laterale des espaces connectes).
 */
export function prefetchRoute(pathname) {
  for (const { route } of matchRoutes(routes, pathname) || []) {
    lazyNames(route.element, []).forEach(load);
  }
}

function load(name) {
  if (done.has(name)) return;
  done.add(name);
  // En cas d'echec (hors ligne), on reessaiera au prochain survol ; le clic charge la page.
  loaders[name]().catch(() => done.delete(name));
}

/**
 * Ecoute deleguee sur le document : survol, focus clavier et debut de toucher d'un lien interne.
 * Un seul ecouteur couvre tous les liens (navigation, barre laterale, cartes, tableaux).
 */
export function usePrefetchOnIntent() {
  useEffect(() => {
    // Economie de donnees demandee par l'utilisateur : pas de prechargement.
    if (navigator.connection?.saveData) return undefined;
    function onIntent(e) {
      const link = e.target.closest?.("a[href]");
      if (!link || link.origin !== window.location.origin || link.target === "_blank") return;
      prefetchRoute(link.pathname);
    }
    const opts = { passive: true };
    document.addEventListener("pointerover", onIntent, opts);
    document.addEventListener("focusin", onIntent, opts);
    document.addEventListener("touchstart", onIntent, opts);
    return () => {
      document.removeEventListener("pointerover", onIntent, opts);
      document.removeEventListener("focusin", onIntent, opts);
      document.removeEventListener("touchstart", onIntent, opts);
    };
  }, []);
}
