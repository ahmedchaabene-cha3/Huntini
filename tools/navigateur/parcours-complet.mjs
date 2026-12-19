// Scenario de bout en bout pilote par l'interface (aucun rechargement de page entre une action
// et la verification de son resultat). Donnees modifiees : relancer `seed --reset` ensuite.
const HELPERS = `
window.__set = (sel, val) => {
  const el = document.querySelector(sel);
  if (!el) throw new Error("champ introuvable " + sel);
  const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, val);
  el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
};
window.__click = (text, sel = "button, a") => {
  const el = [...document.querySelectorAll(sel)].find((b) => b.textContent.trim().includes(text) && !b.disabled);
  if (!el) throw new Error("bouton introuvable : " + text);
  el.click();
};
window.__text = () => document.body.innerText;
`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];

async function step(page, name, actions, check, delay = 1500) {
  try {
    await page.eval(HELPERS);
    for (const a of actions) await page.eval(a);
    await wait(delay);
    const ok = await page.eval(check);
    results.push([ok ? "OK " : "KO ", name]);
    console.log(ok ? "OK " : "KO ", name);
    if (!ok) console.log("   texte visible :", (await page.eval("document.querySelector('main')?.innerText.slice(0, 400)")).replace(/\n/g, " | "));
  } catch (e) {
    results.push(["ERR", name]);
    console.log("ERR", name, e.message);
  }
}

export default async function (page) {
  const stamp = Date.now().toString().slice(-6);
  const title = `XSS stocké e2e ${stamp}`;

  // 1. Contact (visiteur)
  await page.goto("/contact");
  await step(page, "Contact : message envoyé", [
    `__set("#f-name", "Visiteur E2E")`, `__set("#f-email", "visiteur@example.org")`,
    `__set("#f-message", "Bonjour, nous souhaitons proposer un programme pour notre association.")`,
    `__click("Envoyer le message")`,
  ], `__text().includes("Message envoyé")`);

  // 2. Inscription d'un etudiant
  await page.goto("/inscription");
  await step(page, "Inscription : compte créé, redirection vers la vérification, en-tête connecté", [
    `__set("#f-username", "e2e_${stamp}")`, `__set("#f-email", "e2e.${stamp}@universite.example")`,
    `__set("#f-password", "Huntini-e2e-2026!")`, `document.querySelector("#f-accept_rules").click()`,
    `__click("Créer mon compte")`,
  ], `location.pathname === "/inscription/verification" && !!document.querySelector(".user-pill")`, 2500);
  await page.logout();

  // 3. Etudiant : profil, rapport, commentaire
  await page.login("nour.t@universite.example");
  await page.goto("/etudiant/profil");
  await step(page, "Profil : bio mise à jour", [
    `__set("#f-bio", "Bio mise à jour par le test ${stamp}")`, `__click("Enregistrer")`,
  ], `__text().includes("Profil enregistré") && document.querySelector("#f-bio").value.includes("${stamp}")`);

  const scope = await page.eval(`fetch("/api/programs/portail-du-club-numerique/").then((r) => r.json()).then((p) => p.scope_in[0])`);
  await page.goto("/programmes/portail-du-club-numerique/rapport");
  await step(page, "Soumission : rapport créé, page du rapport affichée", [
    `__set("#f-title", "${title}")`, `__set("#f-target_url", "${scope.replace("*.", "x.")}/profil")`,
    `__set("#f-steps", "1. Ouvrir le profil\\n2. Injecter une charge utile\\n3. Observer l'exécution du script")`,
    `document.querySelector("#f-accept_rules").click()`, `__click("Envoyer le rapport")`,
  ], `/\\/etudiant\\/rapports\\/\\d+$/.test(location.pathname) && document.querySelector("h1")?.textContent === "${title}"`, 3000);
  const reportId = await page.eval(`location.pathname.split("/").pop()`);

  await step(page, "Commentaire : ajouté au fil sans rechargement", [
    `__set("#comment-body", "Précision ${stamp} : la charge utile fonctionne aussi dans le titre.")`,
    `__click("Envoyer le commentaire")`,
  ], `[...document.querySelectorAll(".thread .comment p")].some((p) => p.textContent.includes("Précision ${stamp}"))`);
  await page.logout();

  // 4. Organisation : prise en charge puis refus
  await page.login("contact@club-numerique.example");
  await page.goto(`/organisation/rapports/${reportId}`);
  await step(page, "Qualification : prise en charge (statut En analyse affiché)", [
    `__click("Prendre en charge")`,
  ], `document.querySelector(".wf-step.now")?.textContent.includes("En analyse")`);
  await step(page, "Qualification : refus confirmé (statut Refusé affiché)", [
    `__click("Refuser")`, `new Promise((r) => setTimeout(r, 300))`, `__click("Refuser", ".modal button")`,
  ], `document.querySelector(".wf-step.end-bad")?.textContent.includes("Refusé")`);
  await page.logout();

  // 5. Etudiant : contestation
  await page.login("nour.t@universite.example");
  await page.goto(`/etudiant/rapports/${reportId}`);
  await step(page, "Contestation : envoyée, panneau « Contestation » affiché", [
    `__click("Contester la décision")`, `new Promise((r) => setTimeout(r, 300))`,
    `__set("#dispute-reason", "La cible est bien dans le périmètre et la faille est reproductible.")`,
    `__click("Envoyer", "aside form button")`,
  ], `document.querySelector("aside").innerText.includes("Contestation") && document.querySelector("aside").innerText.includes("reproductible")`);
  await page.logout();

  // 6. Administration : arbitrage, publication, suspension
  await page.login("admin@huntini.example");
  const disputeId = await page.eval(`fetch("/api/admin/disputes/").then((r) => r.json()).then((l) => l.find((d) => d.report.id === ${reportId})?.id)`);
  await page.goto(`/administration/litiges/${disputeId}`);
  await step(page, "Arbitrage : rapport rouvert (statut En analyse affiché)", [
    `__set("#arb-note", "Cible vérifiée : dans le périmètre. Le rapport doit être requalifié.")`,
    `__click("Rouvrir le rapport")`, `new Promise((r) => setTimeout(r, 300))`, `__click("Rouvrir", ".modal button")`,
  ], `document.querySelector(".wf-step.now")?.textContent.includes("En analyse") && __text().includes("Rapport rouvert")`);

  const pendingId = await page.eval(`fetch("/api/admin/programs/").then((r) => r.json()).then((l) => l[0]?.id)`);
  await page.goto(`/administration/programmes/${pendingId}`);
  await step(page, "Validation de programme : publié, retour à la liste", [
    `document.querySelectorAll("aside input[type=checkbox]").forEach((c) => c.click())`,
    `new Promise((r) => setTimeout(r, 200))`, `__click("Publier")`, `new Promise((r) => setTimeout(r, 300))`,
    `__click("Publier", ".modal button")`,
  ], `location.pathname === "/administration/programmes" && __text().includes("est publié")`, 2500);

  await page.goto(`/administration/utilisateurs?q=e2e_${stamp}`);
  await page.eval(HELPERS);
  await page.eval(`__set("input[type=search]", "e2e_${stamp}")`);
  await wait(1200);
  await step(page, "Suspension : bouton devient « Réactiver »", [
    `__click("Suspendre")`, `new Promise((r) => setTimeout(r, 300))`,
    `document.querySelector(".modal") ? __click("Suspendre", ".modal button") : null`,
  ], `[...document.querySelectorAll("tbody button")].some((b) => b.textContent.includes("Réactiver"))`);
  await page.logout();

  // 7. Organisation : validation finale et creation de programme
  await page.login("contact@club-numerique.example");
  await page.goto(`/organisation/rapports/${reportId}`);
  await step(page, "Validation : faille validée, points affichés", [
    `__set("#final-sev", "high")`, `__click("Valider la faille")`, `new Promise((r) => setTimeout(r, 300))`,
    `__click("Valider", ".modal button")`,
  ], `document.querySelector(".wf-step.now")?.textContent.includes("Validé") && __text().includes("+50 pts")`);

  await page.goto("/organisation/programmes/nouveau");
  await step(page, "Création de programme : brouillon enregistré et listé", [
    `__set("#f-name", "Programme e2e ${stamp}")`,
    `__set("#f-description", "Application de test créée par le scénario de bout en bout.")`,
    `__set("#f-scope_in", "e2e${stamp}.example")`, `__click("Enregistrer le brouillon")`,
  ], `location.pathname === "/organisation/programmes" && __text().includes("Programme e2e ${stamp}")`, 2500);
  await page.logout();

  const ko = results.filter(([s]) => s !== "OK ").length;
  console.log(`\n${results.length - ko}/${results.length} étapes réussies`);
}
