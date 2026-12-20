import { tr } from "../i18n";
/**
 * Controle d'un lien saisi dans un profil : message d'erreur, ou "" si le lien convient.
 * domain (facultatif) : site vers lequel le lien doit pointer, sous-domaines compris.
 * Aide a la saisie seulement : le serveur refait la verification (accounts/serializers.py).
 */
export function linkError(value, domain) {
  const url = value?.trim();
  if (!url) return "";
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return tr("Adresse web complète attendue (https://…).");
  }
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname.includes("."))
    return tr("Adresse web complète attendue (https://…).");
  const host = parsed.hostname.toLowerCase();
  if (domain && host !== domain && !host.endsWith(`.${domain}`))
    return tr("Le lien doit pointer vers {0}.", domain);
  return "";
}
