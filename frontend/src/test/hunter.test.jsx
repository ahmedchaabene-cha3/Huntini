// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HunterHero from "../components/hunter/HunterHero";
import Academy from "../pages/public/Academy";
import NotFound from "../pages/public/NotFound";
import { a11yViolations, renderRoute } from "./render";

vi.mock("../services/endpoints", () => ({
  authApi: { me: vi.fn(() => Promise.resolve({ user: null })) },
}));
afterEach(() => vi.useRealTimers());

const button = () => screen.findByRole("button", { name: /Hunter, la mascotte/ });

describe("Hunter", () => {
  it("change de réplique au clic, est utilisable au clavier et reste accessible", async () => {
    const { container } = renderRoute(<HunterHero />);
    expect(await screen.findByText(/moi c’est Hunter/)).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
    fireEvent.click(await button());
    expect(screen.getByText(/On dirait que vous cherchez une faille/)).toBeTruthy();
  });

  it("revient à la première réplique après la dernière", async () => {
    renderRoute(<HunterHero />);
    const b = await button();
    for (let i = 0; i < 5; i++) fireEvent.click(b);
    expect(screen.getByText(/moi c’est Hunter/)).toBeTruthy();
  });

  it("apparaît sur la page introuvable", async () => {
    const { container } = renderRoute(<NotFound />);
    expect(await screen.findByText(/Hunter a perdu le signal/)).toBeTruthy();
    expect(container.querySelector(".hunter.confused")).toBeTruthy();
  });

  it("présente l'Academy comme une page en développement, sans cours ouvert", async () => {
    const { container } = renderRoute(<Academy />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Apprendre avec Hunter" }),
    ).toBeTruthy();
    expect(screen.getByText(/ne sont pas encore disponibles/)).toBeTruthy();
    expect(screen.getAllByText("Bientôt")).toHaveLength(10);
    expect(screen.getByRole("img", { name: "SUP’COM" })).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });
});
