// Parcourt toutes les pages de chaque role et verifie : un h1, un main, pas d'etat d'erreur,
// pas d'erreur console, pas de defilement horizontal.
const ROLES = {
  "nour.t@universite.example": [
    "/etudiant", "/etudiant/rapports", "/etudiant/rapports/__REPORT__", "/etudiant/profil",
    "/etudiant/badges", "/programmes/portail-du-club-numerique", "/programmes/portail-du-club-numerique/rapport",
  ],
  "contact@club-numerique.example": [
    "/organisation", "/organisation/programmes", "/organisation/programmes/nouveau",
    "/organisation/programmes/__PROGRAM__", "/organisation/programmes/__PROGRAM__/stats",
    "/organisation/rapports", "/organisation/rapports/__ORGREPORT__", "/organisation/profil",
  ],
  "admin@huntini.example": [
    "/administration", "/administration/programmes", "/administration/programmes/__PENDING__",
    "/administration/litiges", "/administration/litiges/__DISPUTE__", "/administration/utilisateurs",
  ],
};

export default async function (page) {
  for (const [email, paths] of Object.entries(ROLES)) {
    console.log(`\n== ${email} : login HTTP ${await page.login(email)}`);
    const ids = await page.eval(`(async () => {
      const j = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null));
      const out = {};
      const sr = await j("/api/student/reports/"); if (Array.isArray(sr) && sr[0]) out.REPORT = sr[0].id;
      const op = await j("/api/org/programs/"); if (Array.isArray(op) && op[0]) out.PROGRAM = op.find((p) => p.status === "published")?.id ?? op[0].id;
      const orr = await j("/api/org/reports/"); if (Array.isArray(orr) && orr[0]) out.ORGREPORT = orr[0].id;
      const ap = await j("/api/admin/programs/?status=all"); if (Array.isArray(ap) && ap[0]) out.PENDING = (ap.find((p) => p.status === "pending") || ap[0]).id;
      const ad = await j("/api/admin/disputes/?status=all"); if (Array.isArray(ad) && ad[0]) out.DISPUTE = ad[0].id;
      return out;
    })()`);
    for (const raw of paths) {
      const path = raw.replace(/__(\w+)__/g, (_, k) => ids[k]);
      page.consoleErrors.length = 0;
      await page.goto(path, 2500);
      const s = await page.summary();
      const flag = s.h1s === 1 && s.mains === 1 && !s.error && !page.consoleErrors.length ? "OK " : "KO ";
      console.log(`${flag} ${path} | h1=[${s.h1}] h1s=${s.h1s} mains=${s.mains} erreur=${s.error}${page.consoleErrors.length ? " console=" + page.consoleErrors.join(" / ") : ""}`);
    }
    await page.logout();
  }
}
