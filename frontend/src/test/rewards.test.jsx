// @vitest-environment jsdom
// Recompenses : offre d'un programme, montants, suivi du versement ; bandeau de l'accueil.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RewardPanel from "../components/rewards/RewardPanel";
import LogoBar from "../components/ui/LogoBar";
import { useAuth } from "../context/AuthContext";
import { authApi, reportApi } from "../services/endpoints";
import { offerFor, offerSummary, rewardErrors, suggestedAmounts } from "../utils/rewards";
import { PROGRAM, STUDENT } from "./fixtures";
import { a11yViolations, renderRoute } from "./render";

vi.mock("../services/api", async (importOriginal) => ({
  ...(await importOriginal()),
  ensureCsrf: () => Promise.resolve(),
}));
vi.mock("../services/endpoints", () => ({
  authApi: { me: vi.fn() },
  reportApi: { reward: vi.fn() },
}));

const plain = (s) => s.replace(/\s/g, " ");
const report = (status, reward_actions) => ({
  id: 7,
  author: "nour_t",
  permissions: { reward_actions },
  reward: {
    type: "money",
    amount: 1500,
    label: "1500 DT",
    status,
    due_at: "2026-12-01T10:00:00Z",
    disputable_at: "2026-12-15T10:00:00Z",
  },
});
const setReport = vi.fn();
function Panel({ data }) {
  const { user } = useAuth();
  return user ? <RewardPanel report={data} setReport={setReport} /> : null;
}

beforeEach(() => {
  vi.clearAllMocks();
  authApi.me.mockResolvedValue({ user: STUDENT });
  reportApi.reward.mockResolvedValue({ id: 7 });
});

describe("Offre", () => {
  it("affiche les montants en dinars tunisiens", () => {
    expect(plain(offerSummary(PROGRAM.reward))).toBe("De 200 à 1 500 DT");
    expect(plain(offerFor(PROGRAM.reward, "high"))).toBe("800 DT");
    expect(offerFor(PROGRAM.reward, "low")).toBe("");
    expect(offerSummary({ type: "none" })).toBe("");
  });

  it("contrôle les montants saisis", () => {
    const money = (critical, high) => ({
      reward_type: "money",
      reward_critical: critical,
      reward_high: high,
      reward_medium: "",
      reward_low: 0,
    });
    expect(rewardErrors(money("1500", "800"))).toEqual({});
    expect(rewardErrors(money("0", "0")).reward_critical).toContain("au moins un montant");
    expect(rewardErrors(money("300", "500")).reward_critical).toContain("plus grave");
    expect(rewardErrors(money("250.5", "0")).reward_critical).toContain("entier");
    expect(rewardErrors(money("150", "0")).reward_critical).toContain("entre 200 et 2000");
  });
});

it("conseille des montants valides, plus élevés pour une startup que pour un club", () => {
  const [startup, club] = ["startup", "club"].map(suggestedAmounts);
  expect(startup.reward_critical).toBeGreaterThan(club.reward_critical);
  for (const v of [startup, club, suggestedAmounts("")])
    expect(rewardErrors({ reward_type: "money", ...v })).toEqual({});
});

describe("Suivi", () => {
  it("demande une confirmation avant de déclarer la réception", async () => {
    const { container } = renderRoute(<Panel data={report("paid", ["confirm", "dispute"])} />);
    fireEvent.click(await screen.findByRole("button", { name: "J’ai reçu la récompense" }));
    expect(reportApi.reward).not.toHaveBeenCalled();
    expect(await a11yViolations(container)).toEqual([]);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Oui, je l’ai reçue" }));
    await waitFor(() =>
      expect(reportApi.reward).toHaveBeenCalledWith(7, { action: "confirm", note: "" }),
    );
    await waitFor(() => expect(setReport).toHaveBeenCalled());
  });

  it("exige une explication pour signaler un problème", async () => {
    renderRoute(<Panel data={report("paid", ["confirm", "dispute"])} />);
    fireEvent.click(await screen.findByRole("button", { name: "Signaler un problème" }));
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
    expect(await screen.findByText(/20 caractères minimum/)).toBeTruthy();
    expect(reportApi.reward).not.toHaveBeenCalled();
  });

  it("n'affiche aucun bouton tant que rien n'est possible", async () => {
    renderRoute(<Panel data={report("due", [])} />);
    expect(await screen.findByText(/15 décembre 2026/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Bandeau de l'accueil", () => {
  it("annonce chaque nom une seule fois", async () => {
    const { container } = renderRoute(<LogoBar />);
    expect(screen.getAllByRole("listitem")).toHaveLength(13);
    expect(screen.getAllByRole("img", { name: "ENIT" })).toHaveLength(1);
    expect(screen.queryByText("ENIT")).toBeNull();
    expect(screen.getByText("Partenaires")).toBeTruthy();
    expect(await a11yViolations(container)).toEqual([]);
  });
});
