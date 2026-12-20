// @vitest-environment jsdom
// Profils : formulaire (etudiant et organisation), page publique du chercheur et encadre
// « A propos de l'organisation » d'un programme.
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProfileForm from "../components/account/ProfileForm";
import { useAuth } from "../context/AuthContext";
import ProgramDetail from "../pages/public/ProgramDetail";
import Researcher from "../pages/public/Researcher";
import { authApi, publicApi } from "../services/endpoints";
import { ORG, PROGRAM, STUDENT } from "./fixtures";
import { a11yViolations, renderRoute } from "./render";

vi.mock("../services/api", async (importOriginal) => ({
  ...(await importOriginal()),
  ensureCsrf: () => Promise.resolve(),
}));
vi.mock("../services/endpoints", () => ({
  authApi: { me: vi.fn(), updateMe: vi.fn() },
  publicApi: { program: vi.fn(), researcher: vi.fn() },
}));

function Form(props) {
  const { user } = useAuth();
  return user ? <ProfileForm {...props} /> : null;
}

const RESEARCHER = {
  username: "nour_t",
  initials: "NT",
  bio: "",
  verified: true,
  date_joined: "2026-10-01T10:00:00Z",
  real_name: "",
  university: "SUP'COM",
  field_of_study: "Cybersécurité",
  study_level: "Master 1",
  skills: ["Web", "API"],
  website: "https://nour.example",
  github: "https://github.com/nour",
  linkedin: "",
  summary: { points: 120, rank: 1, validated: 2 },
  validated: [],
  badges: [],
};

const showProgram = (org) => {
  publicApi.program.mockResolvedValue({ ...PROGRAM, org: { ...ORG, ...org } });
  return renderRoute(<ProgramDetail />, { path: "/programmes/:slug", url: "/programmes/p" });
};

beforeEach(() => {
  vi.clearAllMocks();
  authApi.me.mockResolvedValue({ user: STUDENT });
  authApi.updateMe.mockImplementation((v) => Promise.resolve({ user: { ...STUDENT, ...v } }));
});

describe("Formulaire de profil", () => {
  it("enregistre les études et les compétences d'un étudiant", async () => {
    const { container } = renderRoute(<Form />);
    fireEvent.change(await screen.findByLabelText(/Établissement/), {
      target: { value: "SUP'COM" },
    });
    fireEvent.change(screen.getByLabelText(/Niveau d’études/), { target: { value: "master1" } });
    fireEvent.click(screen.getByLabelText("Web"));
    expect(screen.getByLabelText(/Afficher mon nom/).checked).toBe(false);
    expect(await a11yViolations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(authApi.updateMe).toHaveBeenCalledWith(
        expect.objectContaining({ university: "SUP'COM", study_level: "master1", skills: ["web"] }),
      ),
    );
  });

  it("refuse un lien GitHub qui pointe ailleurs", async () => {
    renderRoute(<Form />);
    fireEvent.change(await screen.findByLabelText(/GitHub/), {
      target: { value: "https://github.com.evil.example/x" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByText(/doit pointer vers github.com/)).toBeTruthy();
    expect(authApi.updateMe).not.toHaveBeenCalled();
  });

  it("propose les champs d'une organisation, sans ceux d'un étudiant", async () => {
    authApi.me.mockResolvedValue({
      user: { ...STUDENT, role: "organization", display_name: "Club" },
    });
    const { container } = renderRoute(<Form organization />);
    expect(await screen.findByLabelText(/Personne à contacter/)).toBeTruthy();
    expect(screen.getByLabelText(/LinkedIn/)).toBeTruthy();
    expect(screen.queryByLabelText(/Établissement/)).toBeNull();
    expect(await a11yViolations(container)).toEqual([]);
  });
});

describe("Pages publiques", () => {
  it("affiche études, compétences et liens du chercheur", async () => {
    publicApi.researcher.mockResolvedValue(RESEARCHER);
    const { container } = renderRoute(<Researcher />, {
      path: "/chercheurs/:username",
      url: "/chercheurs/nour_t",
    });
    expect(await screen.findByText(/Cybersécurité · Master 1 · SUP'COM/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /GitHub/ }).getAttribute("rel")).toContain("noopener");
    expect(screen.getByRole("link", { name: /Portfolio/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /LinkedIn/ })).toBeNull();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("affiche le site et le LinkedIn de l'organisation quand ils existent", async () => {
    const { container } = showProgram({
      bio: "Club d'informatique",
      type: "Club",
      city: "Tunis",
      website: "https://club.example",
      linkedin: "https://www.linkedin.com/company/club",
      contact_email: "contact@club.example",
    });
    expect(await screen.findByRole("heading", { name: "À propos de l’organisation" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Site web/ }).href).toBe("https://club.example/");
    expect(screen.getByRole("link", { name: /LinkedIn/ })).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("masque l'encadré quand l'organisation n'a rien renseigné", async () => {
    showProgram({ bio: "", type: "", city: "", website: "", linkedin: "", contact_email: "" });
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.queryByText("À propos de l’organisation")).toBeNull();
  });
});
