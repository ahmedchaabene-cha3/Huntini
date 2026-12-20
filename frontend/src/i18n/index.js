// Langue du site : francais (textes ecrits dans le code) ou anglais (dictionnaire en.js, telecharge
// seulement si besoin). La langue est lue une fois au demarrage ; en changer recharge la page.
const STORAGE_KEY = "huntini-langue";

function readLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "fr";
  } catch {
    return "fr"; // stockage bloque, ou tests sans navigateur
  }
}

export const lang = readLanguage();
export const locale = lang === "en" ? "en-GB" : "fr-FR";

let words = null;
let patterns = [];

/** A attendre avant de charger l'application : des textes sont traduits des l'import des modules. */
export async function loadLanguage() {
  document.documentElement.lang = lang;
  if (lang === "en") ({ WORDS: words, PATTERNS: patterns } = await import("./en"));
}

const lookup = (text) => words?.[text] ?? words?.[text.replaceAll("'", "’")];

/** Traduit un texte ; {0}, {1}… sont remplaces par les arguments. Sans traduction : le francais. */
export function tr(text, ...args) {
  return (lookup(text) ?? text).replace(/\{(\d)\}/g, (hole, i) => args[i] ?? hole);
}

function trMessage(text) {
  const exact = lookup(text);
  if (exact) return exact;
  for (const [regex, english] of patterns) {
    const match = text.match(regex);
    if (match) return english.replace(/\{(\d)\}/g, (_, i) => tr(match[Number(i) + 1]));
  }
  return text;
}

const isServerText = (key, parent) =>
  key === "detail" ||
  key === "label" ||
  key === "description" ||
  key.endsWith("_label") ||
  (key === "body" && parent.is_system);

/** Traduit les libelles et messages connus d'une reponse de l'API, jamais les textes des utilisateurs. */
export function trServer(data, inErrors = false) {
  if (!words || data === null || typeof data !== "object") return data;
  if (Array.isArray(data))
    return data.map((v) =>
      inErrors && typeof v === "string" ? trMessage(v) : trServer(v, inErrors),
    );
  return Object.fromEntries(
    Object.entries(data).map(([key, v]) => {
      if (typeof v === "string")
        return [key, inErrors || isServerText(key, data) ? trMessage(v) : v];
      return [key, trServer(v, inErrors || key === "errors")];
    }),
  );
}

export function switchLanguage() {
  try {
    localStorage.setItem(STORAGE_KEY, lang === "en" ? "fr" : "en");
  } catch {
    return; // stockage bloque : le choix ne peut pas etre retenu
  }
  window.location.reload();
}
