// @vitest-environment jsdom
// Tests des composants transverses : bouton de chargement, pagination, ecran d'erreur.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import RouteError from "../components/layout/RouteError";
import { CommentThread } from "../components/reports/ReportView";
import Button from "../components/ui/Button";
import Pagination from "../components/ui/Pagination";
import { renderRoute } from "./render";

afterEach(cleanup);

describe("Button", () => {
  it("se désactive et annonce le chargement pendant un envoi", () => {
    render(<Button loading>Envoyer</Button>);
    const button = screen.getByRole("button", { name: "Envoyer" });
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("type")).toBe("button");
  });
});

describe("Pagination", () => {
  it("marque la page courante et change de page", () => {
    const onChange = vi.fn();
    render(<Pagination page={2} pages={5} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Page 2 sur 5" }).getAttribute("aria-current")).toBe(
      "page",
    );
    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("n'affiche rien pour une seule page", () => {
    const { container } = render(<Pagination page={1} pages={1} onChange={() => {}} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("RouteError (errorElement)", () => {
  it("remplace une page en erreur par un écran dans la charte, sans trace technique", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Broken() {
      throw new Error("TypeError interne : x is undefined");
    }
    const router = createMemoryRouter([
      { path: "/", element: <Broken />, errorElement: <RouteError /> },
    ]);
    render(<RouterProvider router={router} future={{ v7_startTransition: true }} />);
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Retour à l’accueil" }).getAttribute("href")).toBe("/");
    expect(document.body.textContent).not.toContain("x is undefined");
  });
});

describe("Fil d'un rapport", () => {
  it.each([
    ["Faille validée (gravité Élevée) : 50 points crédités.", "ev-valid"],
    ["Bug validated (severity: High): 50 points credited.", "ev-valid"],
    ["Rapport refusé.", "ev-bad"],
    ["Report rejected.", "ev-bad"],
    ["Decision disputed: the Huntini team will arbitrate.", "ev-bad"],
    ["Report taken on: status “In review”.", "ev-review"],
  ])("colore « %s » en français comme en anglais", (body, tone) => {
    const comment = { id: 1, author: { name: "Club" }, body, is_system: true, created_at: "" };
    const { container } = renderRoute(<CommentThread report={{ id: 1, comments: [comment] }} />);
    expect(container.querySelector(".event").className).toContain(tone);
  });
});
