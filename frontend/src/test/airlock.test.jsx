// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AirlockCard from "../components/airlock/AirlockCard";
import HunterAvatar from "../components/hunter/HunterAvatar";
import { authApi, studentApi } from "../services/endpoints";
import { ORGANIZATION_AVATARS, owaspFor, STUDENT_AVATARS } from "../utils/constants";
import { checkScope, VERDICT } from "../utils/scope";
import { PROGRAM, STUDENT } from "./fixtures";
import { a11yViolations, renderRoute } from "./render";

vi.mock("../services/api", async (importOriginal) => ({
  ...(await importOriginal()),
  ensureCsrf: () => Promise.resolve(),
}));
vi.mock("../services/endpoints", () => ({
  authApi: { me: vi.fn() },
  publicApi: { assetUrl: (slug) => `/api/programs/${slug}/file/` },
  studentApi: { access: vi.fn(), acceptAccess: vi.fn() },
}));

const LOCK = { ...PROGRAM, kind: "embedded", access: { file_size: 2048, has_notes: true } };
const OPENED = {
  granted: true,
  revoked: false,
  accepted_at: "2026-10-01T10:00:00Z",
  notes: "Clé de test : demo",
  file: { name: "serrure.bin", size: 2048, sha256: "ab".repeat(32) },
};

beforeEach(() => {
  authApi.me.mockResolvedValue({ user: STUDENT });
  studentApi.access.mockResolvedValue({ granted: false, revoked: false });
  studentApi.acceptAccess.mockResolvedValue(OPENED);
});

describe("Sas sécurisé", () => {
  it("ne remet le contenu qu'après l'engagement de confidentialité", async () => {
    const { container } = renderRoute(<AirlockCard program={LOCK} />);
    const open = await screen.findByRole("button", { name: "Ouvrir le sas" });
    expect(open.disabled).toBe(true);
    expect(screen.queryByText(/serrure.bin/)).toBeNull();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(open);
    const link = await screen.findByRole("link", { name: /serrure.bin/ });
    expect(link.getAttribute("href")).toBe(`/api/programs/${LOCK.slug}/file/`);
    expect(screen.getByText("Clé de test : demo")).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("n'appelle pas l'API pour un visiteur, et disparaît si le sas est vide", async () => {
    authApi.me.mockResolvedValue({ user: null });
    studentApi.access.mockClear();
    renderRoute(<AirlockCard program={LOCK} />);
    expect(await screen.findByText(/adresse universitaire est vérifiée/)).toBeTruthy();
    expect(studentApi.access).not.toHaveBeenCalled();
    const empty = renderRoute(<AirlockCard program={PROGRAM} />);
    await waitFor(() => expect(empty.container.querySelector(".card")).toBeNull());
  });
});

describe("Types de cible et avatars", () => {
  it("compare les cibles nommées mot pour mot", () => {
    const check = (t) => checkScope(t, ["firmware 2.1"], ["serveur"], true).verdict;
    expect(["Firmware  2.1", "serveur", "firmware 2", ""].map(check)).toEqual([
      VERDICT.IN,
      VERDICT.OUT,
      VERDICT.UNLISTED,
      VERDICT.EMPTY,
    ]);
  });

  it("propose la liste OWASP du type de cible", () => {
    expect(["web", "embedded", "ai"].map((k) => owaspFor(k)[0][0])).toEqual(["A01", "I01", "L01"]);
    expect(["web", "embedded", "ai"].map((k) => owaspFor(k).length)).toEqual([10, 10, 10]);
  });

  it("a un dessin distinct pour chaque avatar", () => {
    const codes = [...STUDENT_AVATARS, ...ORGANIZATION_AVATARS].map(([code]) => code);
    const drawings = codes.map(
      (code) => renderRoute(<HunterAvatar code={code} />).container.innerHTML,
    );
    expect(new Set(drawings).size).toBe(16);
  });
});
