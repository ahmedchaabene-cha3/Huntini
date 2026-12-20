import { tr } from "../i18n";
// Verification du perimetre cote navigateur : aide a la saisie uniquement.
// Meme algorithme que backend/bounty/scope.py, qui seul fait foi.

export const VERDICT = {
  IN: "in",
  OUT: "out",
  UNLISTED: "unlisted",
  INVALID: "invalid",
  EMPTY: "empty",
};

export function extractHost(value) {
  const raw = (value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname.replace(/\.$/, "").toLowerCase();
    if (!host.includes(".") || /\s/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

export function hostMatches(host, pattern) {
  const p = pattern.trim().toLowerCase();
  if (p.startsWith("*.")) return host.endsWith(`.${p.slice(2)}`);
  return host === p;
}

export function checkScope(target, scopeIn = [], scopeOut = [], named = false) {
  if (!(target || "").trim()) return { verdict: VERDICT.EMPTY, host: null };
  // Embarque et IA : la cible est un nom du perimetre, compare mot pour mot.
  if (named) {
    const host = target.trim().toLowerCase().replace(/\s+/g, " ");
    const verdict = scopeOut.includes(host)
      ? VERDICT.OUT
      : scopeIn.includes(host)
        ? VERDICT.IN
        : VERDICT.UNLISTED;
    return { verdict, host };
  }
  const host = extractHost(target);
  if (!host) return { verdict: VERDICT.INVALID, host: null };
  if (scopeOut.some((p) => hostMatches(host, p))) return { verdict: VERDICT.OUT, host };
  if (scopeIn.some((p) => hostMatches(host, p))) return { verdict: VERDICT.IN, host };
  return { verdict: VERDICT.UNLISTED, host };
}

export function scopeMessage({ verdict, host }) {
  switch (verdict) {
    case VERDICT.IN:
      return { tone: "ok", text: tr("{0} est dans le périmètre du programme.", host) };
    case VERDICT.OUT:
      return {
        tone: "bad",
        text: tr(
          "{0} est explicitement hors périmètre : ce rapport ne peut pas être envoyé.",
          host,
        ),
      };
    case VERDICT.UNLISTED:
      return { tone: "bad", text: tr("{0} ne figure pas dans le périmètre du programme.", host) };
    case VERDICT.INVALID:
      return {
        tone: "bad",
        text: tr(
          "URL invalide : saisissez un nom de domaine, par exemple app.exemple.example/page.",
        ),
      };
    default:
      return {
        tone: "info",
        text: tr("Saisissez l'URL testée : le périmètre est vérifié automatiquement."),
      };
  }
}
