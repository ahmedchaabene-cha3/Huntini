// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

// Loaders remplaces par des espions : on verifie quel chunk serait telecharge, sans le charger.
vi.mock("./loaders", async (importOriginal) => {
  const { loaders } = await importOriginal();
  return {
    loaders: Object.fromEntries(
      Object.keys(loaders).map((name) => [name, vi.fn(() => new Promise(() => {}))]),
    ),
  };
});

// App.jsx enregistre ses routes aupres du prechargement : le test utilise les vraies routes.
await import("../App");
const { prefetchRoute } = await import("./prefetch");
const { loaders } = await import("./loaders");

describe("prefetchRoute", () => {
  it("télécharge le chunk de la page visée, une seule fois", () => {
    prefetchRoute("/programmes/portail-du-club");
    prefetchRoute("/programmes/autre-programme");
    expect(loaders.ProgramDetail).toHaveBeenCalledTimes(1);
    expect(loaders.AppLayout).not.toHaveBeenCalled();
  });

  it("distingue les routes imbriquées et les pages sous une enveloppe", () => {
    prefetchRoute("/organisation/programmes/3/stats");
    expect(loaders.ProgramStats).toHaveBeenCalledTimes(1);
    prefetchRoute("/connexion"); // <GuestOnly><Login /></GuestOnly>
    expect(loaders.Login).toHaveBeenCalledTimes(1);
    expect(() => prefetchRoute("/inconnu/x/y")).not.toThrow();
  });

  it("précharge aussi le layout des espaces connectés, une seule fois", () => {
    prefetchRoute("/programmes/portail-du-club/rapport");
    expect(loaders.SubmitReport).toHaveBeenCalledTimes(1);
    expect(loaders.AppLayout).toHaveBeenCalledTimes(1);
    prefetchRoute("/administration");
    expect(loaders.AppLayout).toHaveBeenCalledTimes(1);
  });
});
