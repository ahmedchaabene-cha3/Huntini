import { useEffect } from "react";
import { tr } from "../i18n";

const SITE_TITLE = tr("Huntini : le bug bounty universitaire");
const DEFAULT_DESCRIPTION = tr(
  "Huntini : le bug bounty universitaire. Un cadre légal pour apprendre la cybersécurité sur de vraies applications.",
);

/** Coupe une description trop longue pour les moteurs de recherche (~160 caracteres). */
function clip(text, max = 160) {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1))}…`;
}

function setMeta(selector, value) {
  document.head.querySelector(selector)?.setAttribute("content", value);
}

/**
 * Titre de l'onglet et meta de la page (description, Open Graph).
 * - title : titre de la page (null : titre du site)
 * - description : resume de la page (facultatif : description par defaut du site)
 */
export function useDocumentTitle(title, description) {
  useEffect(() => {
    const fullTitle = title ? `${title} · Huntini` : SITE_TITLE;
    const desc = clip(description || DEFAULT_DESCRIPTION);
    document.title = fullTitle;
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:title"]', fullTitle);
    setMeta('meta[property="og:description"]', desc);
  }, [title, description]);
}
