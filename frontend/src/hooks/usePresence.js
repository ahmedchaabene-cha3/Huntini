import { useEffect, useState } from "react";

/** Vrai si l'utilisateur a demande de limiter les animations (reglage du systeme). */
export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Garde un element monte le temps de son animation de sortie (boite de dialogue, toast).
 * - open : l'element doit-il etre visible ?
 * - duration : duree de l'animation de sortie en ms (0 si mouvement reduit)
 * Retourne [monte, enSortie] : appliquer une classe de sortie tant que enSortie est vrai.
 */
export function usePresence(open, duration = 180) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    if (!mounted) return undefined;
    const t = setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : duration);
    return () => clearTimeout(t);
  }, [open, mounted, duration]);
  return [open || mounted, mounted && !open];
}
