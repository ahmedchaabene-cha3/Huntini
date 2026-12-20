// @vitest-environment jsdom
// Apres l'inscription, un compte non verifie passe par la page de verification de l'email.
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GuestOnly } from "../components/layout/Layouts";
import { authApi } from "../services/endpoints";
import { STUDENT } from "./fixtures";
import { renderRoute } from "./render";

vi.mock("../services/api", async (importOriginal) => ({
  ...(await importOriginal()),
  ensureCsrf: () => Promise.resolve(),
}));
vi.mock("../services/endpoints", () => ({ authApi: { me: vi.fn() } }));

it("envoie un nouveau compte vers la vérification, et un compte vérifié vers son espace", async () => {
  const extra = [
    { path: "/inscription/verification", element: <p>Vérifiez votre email</p> },
    { path: "/etudiant", element: <p>Espace étudiant</p> },
  ];
  const show = (email_verified) => {
    authApi.me.mockResolvedValue({ user: { ...STUDENT, email_verified } });
    return renderRoute(<GuestOnly signup>Formulaire</GuestOnly>, { path: "/inscription", extra });
  };
  const first = show(false);
  expect(await screen.findByText("Vérifiez votre email")).toBeTruthy();
  first.unmount();
  show(true);
  expect(await screen.findByText("Espace étudiant")).toBeTruthy();
});
