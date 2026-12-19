import { describe, expect, it } from "vitest";
import { asPage, pageWindow } from "./pagination";

describe("pageWindow", () => {
  it("affiche toutes les pages quand il y en a peu", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("resume les longues listes autour de la page courante", () => {
    expect(pageWindow(6, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
    expect(pageWindow(1, 12)).toEqual([1, 2, "…", 12]);
    expect(pageWindow(12, 12)).toEqual([1, "…", 11, 12]);
  });
});

describe("asPage", () => {
  it("accepte une liste simple ou une reponse paginee", () => {
    expect(asPage([1, 2]).count).toBe(2);
    expect(asPage({ results: [1], count: 30, page: 2, pages: 3 })).toMatchObject({
      page: 2,
      pages: 3,
    });
    expect(asPage(null).results).toEqual([]);
  });
});
