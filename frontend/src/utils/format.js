const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return "à l'instant";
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
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

export function ordinal(n) {
  if (n == null) return "–";
  return n === 1 ? "1er" : `${n}e`;
}

export function plural(n, one, many = `${one}s`) {
  return `${n} ${n > 1 ? many : one}`;
}

// Force du mot de passe : longueur (12 minimum cote serveur) et variete.
export function passwordStrength(pwd) {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 12) score++;
  if (pwd.length >= 16) score++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
  return pwd.length < 12 ? Math.min(score, 1) || 1 : Math.max(score, 2);
}

// Delai moyen en jours, au format francais (« 2,5 j ») ; tiret si inconnu.
export function formatDays(days) {
  return days != null ? `${String(days).replace(".", ",")} j` : "–";
}
