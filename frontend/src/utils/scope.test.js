import { describe, expect, it } from "vitest";
import { checkScope, VERDICT } from "./scope";
import { formatSize, ordinal, passwordStrength } from "./format";

const IN = ["app.club.example", "*.api.club.example"];
const OUT = ["admin.club.example"];

describe("checkScope", () => {
  it("accepte une cible du périmètre, avec ou sans schéma", () => {
    expect(checkScope("app.club.example/login", IN, OUT).verdict).toBe(VERDICT.IN);
    expect(checkScope("https://APP.club.example:8443/x", IN, OUT).verdict).toBe(VERDICT.IN);
    expect(checkScope("v1.api.club.example", IN, OUT).verdict).toBe(VERDICT.IN);
  });

  it("refuse les exclusions et les domaines non listés", () => {
    expect(checkScope("admin.club.example", IN, OUT).verdict).toBe(VERDICT.OUT);
    expect(checkScope("api.club.example", IN, OUT).verdict).toBe(VERDICT.UNLISTED);
    expect(checkScope("app.club.example.attacker.example", IN, OUT).verdict).toBe(VERDICT.UNLISTED);
    expect(checkScope("https://app.club.example@evil.example/", IN, OUT).verdict).toBe(
      VERDICT.UNLISTED,
    );
  });

  it("signale une saisie vide ou invalide", () => {
    expect(checkScope("", IN, OUT).verdict).toBe(VERDICT.EMPTY);
    expect(checkScope("pas une url", IN, OUT).verdict).toBe(VERDICT.INVALID);
  });
});

describe("format", () => {
  it("formate tailles et rangs", () => {
    expect(formatSize(182 * 1024)).toBe("182 Ko");
    expect(ordinal(1)).toBe("1er");
    expect(ordinal(3)).toBe("3e");
  });

  it("évalue la force du mot de passe", () => {
    expect(passwordStrength("court")).toBe(1);
    expect(passwordStrength("Huntini-demo-2026")).toBe(4);
  });
});
