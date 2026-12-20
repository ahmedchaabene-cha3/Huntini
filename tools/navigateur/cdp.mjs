// Pilote minimal du protocole Chrome DevTools (WebSocket natif de Node >= 22).
// Usage : node cdp.mjs ./<scenario>.mjs  (le scenario exporte default async (page) => {...})
// Variables : BASE (defaut http://localhost:4173), CDP_PORT (defaut 9222).
// Prealable : site lance et Chrome ouvert avec --headless=new --remote-debugging-port=9222 --user-data-dir=<dossier temporaire>.
const BASE = process.env.BASE || "http://localhost:4173";

export async function openPage() {
  const res = await fetch(`http://127.0.0.1:${process.env.CDP_PORT || 9222}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const listeners = [];
  const consoleErrors = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) {
      if (msg.method === "Runtime.exceptionThrown") consoleErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
      if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") consoleErrors.push(`${msg.params.entry.text} ${msg.params.entry.url || ""}`);
      listeners.forEach((l) => l(msg));
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  const page = {
    send,
    consoleErrors,
    async goto(path, wait = 2500) {
      await send("Page.navigate", { url: BASE + path });
      await new Promise((r) => setTimeout(r, wait));
    },
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async viewport(width, height = 900, mobile = false) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    },
    async login(email) {
      await this.goto("/connexion", 1500);
      return this.eval(`(async () => {
        await fetch("/api/auth/csrf/", { credentials: "same-origin" });
        const token = document.cookie.split("; ").find((c) => c.startsWith("csrftoken="))?.split("=")[1];
        const r = await fetch("/api/auth/login/", { method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-CSRFToken": token },
          body: JSON.stringify({ email: ${JSON.stringify(email)}, password: "Huntini-demo-2026" }) });
        return r.status;
      })()`);
    },
    async logout() {
      return this.eval(`(async () => {
        const token = document.cookie.split("; ").find((c) => c.startsWith("csrftoken="))?.split("=")[1];
        const r = await fetch("/api/auth/logout/", { method: "POST", credentials: "same-origin", headers: { "X-CSRFToken": token } });
        return r.status;
      })()`);
    },
    summary() {
      return this.eval(`(() => ({
        h1: document.querySelector("h1")?.textContent.trim(),
        h1s: document.querySelectorAll("h1").length,
        mains: document.querySelectorAll("main").length,
        error: /Chargement impossible|Une erreur est survenue|a rencontré un problème|Page introuvable/.test(document.body.innerText),
        hScroll: document.documentElement.scrollWidth > window.innerWidth,
      }))()`);
    },
    close: () => ws.close(),
  };
  return page;
}

const scenario = process.argv[2];
if (scenario) {
  const mod = await import(new URL(scenario, import.meta.url));
  const page = await openPage();
  try {
    await mod.default(page);
  } finally {
    page.close();
  }
}
