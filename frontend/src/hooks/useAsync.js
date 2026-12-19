import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Charge une ressource et expose { data, error, loading, reload, refresh, setData }.
 * Les reponses obsoletes (deps changees entre-temps) sont ignorees.
 *
 * - reload() : recharge en affichant l'etat de chargement (bouton « Réessayer »)
 * - refresh() : recharge en silence, sans squelette ni message d'erreur (donnees conservees)
 * - options.revalidateOnFocus : refresh() quand l'onglet redevient visible, pour afficher
 *   les actions faites entre-temps par l'autre partie (statut d'un rapport, commentaire...)
 */
export function useAsync(fn, deps = [], { revalidateOnFocus = false } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const callId = useRef(0);

  const run = useCallback(
    (silent = false) => {
      const id = ++callId.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      return fn()
        .then((data) => {
          if (id === callId.current) setState({ data, error: null, loading: false });
          return data;
        })
        .catch((error) => {
          if (id !== callId.current) return;
          // En silence, une erreur passagere ne remplace pas des donnees deja affichees.
          setState((s) => (silent && s.data ? s : { data: null, error, loading: false }));
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps fournies par l'appelant
    deps,
  );

  useEffect(() => {
    run();
  }, [run]);

  const refresh = useCallback(() => run(true), [run]);

  useEffect(() => {
    if (!revalidateOnFocus) return undefined;
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [revalidateOnFocus, refresh]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater }));
  }, []);

  const reload = useCallback(() => run(false), [run]);
  return { ...state, reload, refresh, setData };
}
