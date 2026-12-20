import { useEffect, useState } from "react";
import Hunter from "./Hunter";
import { tr } from "../../i18n";

const LINES = [
  tr("Salut, moi c’est Hunter ! Je capte les failles à des kilomètres."),
  tr("On dirait que vous cherchez une faille. Besoin d’un coup de main ?"),
  tr("Je vous reçois 5 sur 5. Enfin, 5 points : c’était une faille faible."),
  tr("J’ai voulu scanner le Wi-Fi du voisin. Hors périmètre. Dommage."),
  tr("Pas de harissa sur l’antenne, merci."),
];
const DELAY = 7000;

/**
 * Hunter sur la page d'accueil. Il dit chaque replique une fois puis se tait ;
 * un clic le fait sauter et passe a la suivante.
 */
export default function HunterHero() {
  const [line, setLine] = useState(0);
  const [clicks, setClicks] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || clicks || line >= LINES.length - 1) return undefined;
    const t = setTimeout(() => setLine((n) => n + 1), DELAY);
    return () => clearTimeout(t);
  }, [line, clicks]);

  return (
    <div className="hunter-hero">
      {/* Annonce seulement apres un clic, pour ne pas interrompre la lecture de la page. */}
      <p key={line} className="bubble small" aria-live={clicks ? "polite" : "off"}>
        {LINES[line]}
      </p>
      <button
        type="button"
        className="hunter-btn"
        aria-label={tr("Hunter, la mascotte : écouter une autre réplique")}
        onClick={() => {
          setClicks((n) => n + 1);
          setLine((n) => (n + 1) % LINES.length);
        }}
      >
        {/* La cle relance l'animation de saut a chaque clic. */}
        <span key={clicks} className={clicks ? "hunter-jump" : undefined}>
          <Hunter size={150} follow mood={clicks % LINES.length === 4 ? "party" : "happy"} />
        </span>
      </button>
    </div>
  );
}
