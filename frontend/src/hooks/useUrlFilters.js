import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Filtres d'une liste synchronises avec l'URL (liens partageables, bouton Retour).
 *
 * - defaults : { cle: valeur par defaut } ; une valeur egale au defaut n'apparait pas dans l'URL
 * - retourne [values, update] ; update({ cle: valeur }) remplace l'entree d'historique, sauf
 *   pour un changement de page (on peut revenir a la page precedente avec le bouton Retour).
 *   Tout changement de filtre ramene a la page 1.
 * - values.page est toujours un nombre (1 par defaut).
 */
export function useUrlFilters(defaults) {
  const [params, setParams] = useSearchParams();
  const key = params.toString();

  const values = useMemo(() => {
    const out = {};
    for (const [k, d] of Object.entries(defaults)) out[k] = params.get(k) ?? d;
    out.page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults est une constante de la page
  }, [key]);

  const update = useCallback(
    (next) => {
      const paging = "page" in next;
      setParams(
        (prev) => {
          const merged = { ...Object.fromEntries(prev), ...next };
          if (!paging) delete merged.page;
          return Object.fromEntries(
            Object.entries(merged).filter(
              ([k, v]) =>
                v !== "" &&
                v != null &&
                String(v) !== String(k === "page" ? 1 : (defaults[k] ?? "")),
            ),
          );
        },
        { replace: !paging },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults est une constante de la page
    [setParams],
  );

  return [values, update];
}
