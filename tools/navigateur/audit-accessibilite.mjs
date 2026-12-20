import fs from "fs";
// axe-core est une devDependency du frontend (npm install dans frontend/ au prealable).
const AXE = fs.readFileSync(new URL("../../frontend/node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const PUBLIC = ["/", "/programmes", "/programmes/portail-du-club-numerique", "/classement", "/chercheurs/nour_t",
  "/comment-ca-marche", "/guides", "/apprendre", "/a-propos", "/contact", "/mentions-legales", "/connexion", "/inscription", "/mot-de-passe-oublie", "/introuvable"];
const ROLES = {
  "nour.t@universite.example": ["/etudiant", "/etudiant/rapports", "/etudiant/rapports/6", "/etudiant/profil", "/etudiant/badges", "/programmes/portail-du-club-numerique/rapport"],
  "contact@club-numerique.example": ["/organisation", "/organisation/programmes", "/organisation/programmes/nouveau", "/organisation/programmes/1", "/organisation/programmes/1/stats", "/organisation/rapports", "/organisation/rapports/10", "/organisation/profil"],
  "admin@huntini.example": ["/administration", "/administration/programmes", "/administration/programmes/7", "/administration/litiges", "/administration/litiges/1", "/administration/utilisateurs"],
};
const WIDTHS = [360, 768, 1024, 1440];
const issues = {};
let audited = 0;

async function audit(page, path) {
  await page.goto(path, 2500);
  for (const w of WIDTHS) {
    await page.viewport(w, 900, w < 700);
    await new Promise((r) => setTimeout(r, 250));
    const h = await page.eval(`document.documentElement.scrollWidth > window.innerWidth ? document.documentElement.scrollWidth : 0`);
    if (h) (issues[`débordement horizontal ${w}px`] ||= []).push(`${path} (${h}px)`);
    if (w === 360 || w === 1440) {
      await page.eval(AXE);
      const v = await page.eval(`axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] }).then((r) => r.violations.map((x) => [x.id, x.impact, x.nodes.length, x.nodes[0]?.target.join(" ")]))`);
      for (const [id, impact, n, target] of v) (issues[`${id} (${impact})`] ||= []).push(`${path} @${w} ×${n} ${target}`);
    }
  }
  await page.viewport(1440);
  audited++;
}

export default async function (page) {
  for (const p of PUBLIC) await audit(page, p);
  for (const [email, paths] of Object.entries(ROLES)) {
    await page.login(email);
    for (const p of paths) await audit(page, p);
    await page.logout();
  }
  console.log(`${audited} pages auditées (axe à 360 et 1440 px, débordement à ${WIDTHS.join("/")} px)`);
  const keys = Object.keys(issues);
  if (!keys.length) console.log("Aucune violation.");
  for (const k of keys) console.log(`\n${k} : ${issues[k].length}\n  ` + [...new Set(issues[k])].slice(0, 6).join("\n  "));
}
