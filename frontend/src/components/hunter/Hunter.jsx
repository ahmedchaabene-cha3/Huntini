import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../hooks/usePresence";

const BROWS = {
  happy: ["M30 57q11-8 22-2", "M62 55q11-6 22 2"],
  confused: ["M30 60q11-2 22 0", "M62 50q12-9 23 1"],
  party: ["M29 52q11-10 22-3", "M63 49q11-7 23 3"],
};
const MOUTHS = {
  happy: "M47 99q10 8 20 0",
  confused: "M48 103q5-6 10-1t10-2",
  party: "M45 97q12 17 24 0z",
};

/**
 * Hunter, la mascotte de Huntini : une antenne en fil de fer, avec des yeux et des sourcils.
 * Dessin decoratif, ignore des lecteurs d'ecran : le texte utile est toujours a cote.
 *
 * Props :
 * - mood : "happy" | "confused" (plus de signal) | "party" (bonne nouvelle)
 * - size : hauteur en pixels ; follow : les yeux suivent la souris ; hat : casque de chantier
 */
export default function Hunter({ mood = "happy", size = 120, follow = false, hat = false }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!follow || prefersReducedMotion()) return undefined;
    // Variables CSS plutot qu'un etat React : aucun nouveau rendu pendant le mouvement.
    function look(e) {
      const svg = ref.current;
      if (!svg) return;
      const box = svg.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const far = Math.hypot(dx, dy) || 1;
      const reach = Math.min(5, far / 20);
      svg.style.setProperty("--look-x", `${((dx / far) * reach).toFixed(1)}px`);
      svg.style.setProperty("--look-y", `${((dy / far) * reach).toFixed(1)}px`);
    }
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, [follow]);

  return (
    <svg
      ref={ref}
      className={`hunter ${mood}`}
      viewBox="0 0 114 166"
      height={size}
      width={Math.round((size * 114) / 166)}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="h-shadow" cx="56" cy="160" rx="32" ry="4" />
      <g className="h-body">
        <g className="h-mast">
          <path className="h-edge" d="M57 52V20" strokeWidth="9" />
          <path className="h-wire" d="M57 52V36" strokeWidth="6" />
          <path className="h-wire" d="M57 38V20" strokeWidth="3.5" />
          <circle className="h-tip" cx="57" cy="15" r="6.5" />
          {mood === "confused" ? (
            <text className="h-ask" x="72" y="26">
              ?
            </text>
          ) : (
            <g className="h-waves">
              <path d="M45 7q-5 8 0 16M69 7q5 8 0 16" />
              <path d="M37 2q-9 13 0 26M77 2q9 13 0 26" />
            </g>
          )}
        </g>
        {/* Un seul fil plie : le contour sombre puis le metal, pour rester lisible sur tout fond. */}
        {["h-edge", "h-wire"].map((cls) => (
          <path
            key={cls}
            className={cls}
            strokeWidth={cls === "h-edge" ? 11 : 7}
            d="M57 110V126a11 11 0 0 0 22 0V74a22 22 0 0 0-44 0V150h44"
          />
        ))}
        <g className="h-eyes">
          <circle className="h-eye" cx="42" cy="78" r="13" />
          <circle className="h-eye" cx="72" cy="78" r="13" />
          <g className="h-pupils">
            <circle cx="43" cy="79" r="5.5" />
            <circle cx="71" cy="79" r="5.5" />
            <circle className="h-glint" cx="45" cy="77" r="1.8" />
            <circle className="h-glint" cx="73" cy="77" r="1.8" />
          </g>
        </g>
        {hat && (
          <g className="h-hat">
            <path d="M33 56a24 21 0 0 1 48 0z" />
            <path d="M51 37v13M63 37v13" />
            <path d="M25 56h64" />
          </g>
        )}
        <path className="h-brow" d={BROWS[mood][0]} />
        <path className="h-brow" d={BROWS[mood][1]} />
        <path className="h-mouth" d={MOUTHS[mood]} />
      </g>
    </svg>
  );
}
