// @vitest-environment jsdom
// Tests de pages cles : rendu avec des donnees d'API simulees, comportement et accessibilite
// (axe-core). Les appels reseau sont remplaces par des fonctions simulees (vi.mock).
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from "../pages/auth/Login";
import Home from "../pages/public/Home";
import ProgramDetail from "../pages/public/ProgramDetail";
import Programs from "../pages/public/Programs";
import SubmitReport from "../pages/student/SubmitReport";
import { useAuth } from "../context/AuthContext";
import { authApi, publicApi } from "../services/endpoints";
import { PROGRAM, programPage, STUDENT } from "./fixtures";
import { a11yViolations, renderRoute } from "./render";

vi.mock("../services/api", async (importOriginal) => ({
  ...(await importOriginal()),
  ensureCsrf: () => Promise.resolve(),
}));
vi.mock("../services/endpoints", () => ({
  authApi: { me: vi.fn(), login: vi.fn(), logout: vi.fn() },
  publicApi: {
    programs: vi.fn(),
    program: vi.fn(),
    stats: vi.fn(),
    meta: vi.fn(),
  },
  studentApi: { submitReport: vi.fn() },
}));

/** Comme AppLayout : la page n'est rendue qu'une fois l'utilisateur connecte charge. */
function RequireUser({ children }) {
  const { user } = useAuth();
  return user ? children : null;
}

beforeEach(() => {
  vi.clearAllMocks();
  authApi.me.mockResolvedValue({ user: null });
  publicApi.stats.mockResolvedValue({ programs: 8, validated: 12, researchers: 5 });
  publicApi.programs.mockImplementation((params) =>
    Promise.resolve(params.page ? programPage(2) : programPage(2).results),
  );
  publicApi.program.mockResolvedValue(PROGRAM);
});

describe("Accueil", () => {
  it("affiche les programmes et ne comporte aucune violation d'accessibilite", async () => {
    const { container } = renderRoute(<Home />);
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(await screen.findByText("Programme 1")).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("affiche un état d'erreur avec « Réessayer » si l'API échoue", async () => {
    publicApi.programs.mockRejectedValue(
      Object.assign(new Error("Le serveur ne répond pas."), { status: 0 }),
    );
    renderRoute(<Home />);
    expect(await screen.findByRole("button", { name: "Réessayer" })).toBeTruthy();
  });
});

describe("Programmes", () => {
  it("liste les programmes paginés, annonce le nombre de résultats et reste accessible", async () => {
    const { container } = renderRoute(<Programs />, { path: "/programmes" });
    expect(await screen.findByText("Programme 2")).toBeTruthy();
    expect(screen.getByText("2 programmes")).toBeTruthy();
    expect(publicApi.programs).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("propose d'effacer les filtres quand rien ne correspond", async () => {
    publicApi.programs.mockResolvedValue({ count: 0, page: 1, pages: 1, results: [] });
    renderRoute(<Programs />, { path: "/programmes", url: "/programmes?q=zzz" });
    expect(await screen.findByRole("button", { name: "Effacer les filtres" })).toBeTruthy();
  });
});

describe("Détail d'un programme", () => {
  it("invite un visiteur à se connecter pour soumettre, sans violation", async () => {
    const { container } = renderRoute(<ProgramDetail />, {
      path: "/programmes/:slug",
      url: "/programmes/portail-du-club",
    });
    expect(await screen.findByRole("heading", { level: 1, name: PROGRAM.name })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Se connecter pour soumettre/ })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Fil d’Ariane" })).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });
});

describe("Connexion", () => {
  it("relie les erreurs aux champs et reste accessible", async () => {
    const { container } = renderRoute(<Login />, { path: "/connexion" });
    fireEvent.click(await screen.findByRole("button", { name: "Se connecter" }));
    const email = screen.getByLabelText("Email");
    await waitFor(() => expect(email.getAttribute("aria-invalid")).toBe("true"));
    const errorId = email.getAttribute("aria-describedby");
    expect(document.getElementById(errorId).textContent).toContain("Indiquez votre email");
    expect(await a11yViolations(container)).toEqual([]);
  });
});

describe("Soumission d'un rapport", () => {
  it("vérifie le périmètre en direct et reste accessible", async () => {
    authApi.me.mockResolvedValue({ user: STUDENT });
    const { container } = renderRoute(
      <RequireUser>
        <SubmitReport />
      </RequireUser>,
      {
        path: "/programmes/:slug/rapport",
        url: "/programmes/portail-du-club/rapport",
      },
    );
    const url = await screen.findByLabelText("URL testée");
    fireEvent.change(url, { target: { value: "admin.club.example/login" } });
    expect(await screen.findByText(/explicitement hors périmètre/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Envoyer le rapport" }).disabled).toBe(true);
    fireEvent.change(url, { target: { value: "app.club.example/profil" } });
    expect(await screen.findByText(/est dans le périmètre/)).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });
});
