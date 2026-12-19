const CHECK = `[...document.querySelectorAll("a[href], button, input, select, textarea, [role=button], [tabindex='0']")]
  .filter((e) => e.offsetParent !== null && !e.closest(".sr-only"))
  .map((e) => { const r = e.getBoundingClientRect(); return [e, r]; })
  .filter(([e, r]) => r.width > 0 && (r.height < 44 || r.width < 24) && !(e.tagName === "A" && getComputedStyle(e).display === "inline" && e.closest("p, td, li, .who, .kv")) && !["checkbox","radio"].includes(e.type))
  .map(([e, r]) => e.tagName.toLowerCase() + "." + (e.className || "").toString().split(" ")[0] + " " + Math.round(r.width) + "x" + Math.round(r.height) + " «" + (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 20) + "»")`;
export default async function (page) {
  await page.viewport(360, 800, true);
  const out = {};
  for (const p of ["/", "/programmes", "/programmes/portail-du-club-numerique", "/classement", "/connexion", "/contact"]) {
    await page.goto(p, 2000);
    for (const x of await page.eval(CHECK)) (out[x] ||= []).push(p);
  }
  await page.login("nour.t@universite.example");
  for (const p of ["/etudiant", "/etudiant/rapports", "/etudiant/rapports/6", "/programmes/portail-du-club-numerique/rapport"]) {
    await page.goto(p, 2000);
    for (const x of await page.eval(CHECK)) (out[x] ||= []).push(p);
  }
  await page.logout();
  const keys = Object.keys(out);
  console.log(keys.length ? keys.map((k) => k + "  ← " + [...new Set(out[k])].join(", ")).join("\n") : "Toutes les cibles font au moins 44 px de haut.");
}
