// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PATTERNS, WORDS } from "../i18n/en";

const SRC = path.resolve(__dirname, "..");
const files = fs
  .readdirSync(SRC, { recursive: true })
  .filter((f) => /\.jsx?$/.test(f) && !/(^test|\.test\.|^i18n)/.test(f));
// Textes passes a tr("...") dans le code
const used = files.flatMap((f) =>
  [
    ...fs.readFileSync(path.join(SRC, f), "utf8").matchAll(/\btr\(\s*("(?:[^"\\]|\\.)*"|'[^']*')/g),
  ].map(([, s]) => (s[0] === "'" ? s.slice(1, -1) : JSON.parse(s))),
);
const holes = (s) => [...new Set(s.match(/\{\d\}/g))].sort();

async function inEnglish() {
  localStorage.setItem("huntini-langue", "en");
  vi.resetModules();
  const i18n = await import("../i18n");
  await i18n.loadLanguage();
  return i18n;
}
afterEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe("Version anglaise", () => {
  it("traduit tous les textes du code", () => {
    expect(used.length).toBeGreaterThan(700);
    expect(used.filter((s) => !WORDS[s] && !WORDS[s.replaceAll("'", "’")])).toEqual([]);
  });

  it("garde les valeurs variables dans chaque traduction", () => {
    const bad = Object.entries(WORDS).filter(
      ([fr, en]) => !holes(en).every((h) => holes(fr).includes(h)),
    );
    expect(bad).toEqual([]);
    for (const [regex, en] of PATTERNS)
      expect(holes(en)).toHaveLength(new RegExp(`${regex.source}|`).exec("").length - 1);
  });

  it("traduit les messages du serveur sans toucher aux textes des utilisateurs", async () => {
    const { trServer } = await inEnglish();
    const system = "Faille validée (gravité Élevée) : 50 points crédités.";
    expect(
      trServer({
        title: "Rapport",
        status_label: "Validé",
        comments: [
          { is_system: true, body: system },
          { is_system: false, body: "Rapport refusé." },
        ],
        errors: { email: ["Un compte existe déjà avec cette adresse."] },
      }),
    ).toEqual({
      title: "Rapport",
      status_label: "Validated",
      comments: [
        { is_system: true, body: "Bug validated (severity: High): 50 points credited." },
        { is_system: false, body: "Rapport refusé." },
      ],
      errors: { email: ["An account already exists with this address."] },
    });
  });

  it("adapte pluriels, rangs et montants", async () => {
    await inEnglish();
    const f = await import("../utils/format");
    expect([f.plural(0, "rapport"), f.plural(1, "rapport")]).toEqual(["0 reports", "1 report"]);
    expect([1, 2, 3, 11].map(f.ordinal)).toEqual(["1st", "2nd", "3rd", "11th"]);
    expect(f.formatDT(2000)).toBe("2,000\u00a0DT");
  });

  it("reste en français par défaut", async () => {
    const { lang, tr } = await import("../i18n");
    expect([lang, tr("Programmes")]).toEqual(["fr", "Programmes"]);
  });
});
