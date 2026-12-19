// Numeros de page a afficher : premiere, derniere, voisines de la page courante et « … ».
// Ex. pageWindow(6, 12) -> [1, "…", 5, 6, 7, "…", 12]
export function pageWindow(page, pages, around = 1) {
  const keep = new Set([1, pages]);
  for (let p = page - around; p <= page + around; p++) if (p >= 1 && p <= pages) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(p - sorted[i - 1] === 2 ? p - 1 : "…");
    out.push(p);
  });
  return out;
}

/** Normalise une reponse de liste : paginee ({results, count, page, pages}) ou simple tableau. */
export function asPage(data) {
  if (!data) return { results: [], count: 0, page: 1, pages: 1 };
  if (Array.isArray(data)) return { results: data, count: data.length, page: 1, pages: 1 };
  return { count: data.results.length, page: 1, pages: 1, ...data };
}
