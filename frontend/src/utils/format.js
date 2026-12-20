import { lang, locale, tr } from "../i18n";
import { PASSWORD_MIN } from "./validation";

const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat(locale, {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return tr("à l'instant");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return dateFmt.format(new Date(iso));
}

export function formatDate(iso) {
  return iso ? dateFmt.format(new Date(iso)) : "";
}

export function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return tr("{0} o", bytes);
  if (bytes < 1024 * 1024) return tr("{0} Ko", Math.round(bytes / 1024));
  return tr("{0} Mo", (bytes / 1024 / 1024).toFixed(1).replace(".", lang === "en" ? "." : ","));
}

export function ordinal(n) {
  if (n == null) return "–";
  if (lang === "en") {
    const suffix = { one: "st", two: "nd", few: "rd", other: "th" };
    return `${n}${suffix[new Intl.PluralRules("en", { type: "ordinal" }).select(n)]}`;
  }
  return n === 1 ? "1er" : `${n}e`;
}

export function plural(n, one, many = `${one}s`) {
  // 0 : singulier en francais, pluriel en anglais
  return `${n} ${tr(n > 1 || (lang === "en" && n === 0) ? many : one)}`;
}

// Force du mot de passe : longueur et variete.
export function passwordStrength(pwd) {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= PASSWORD_MIN) score++;
  if (pwd.length >= 16) score++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
  return pwd.length < PASSWORD_MIN ? Math.min(score, 1) || 1 : Math.max(score, 2);
}

// Delai moyen en jours, au format francais (« 2,5 j ») ; tiret si inconnu.
export function formatDays(days) {
  return days != null ? tr("{0} j", String(days).replace(".", lang === "en" ? "." : ",")) : "–";
}

// Montant en dinars tunisiens, sans millimes (« 1 500 DT »).
export function formatDT(amount) {
  return `${amount.toLocaleString(locale)}\u00a0DT`;
}

// Recompense d'un rapport : montant, ou description du cadeau ou de l'attestation.
export function rewardLabel(reward) {
  return reward.type === "money" ? formatDT(reward.amount) : reward.label;
}
