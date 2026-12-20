import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Fil d'Ariane (liste ordonnee dans un <nav> nomme).
 *
 * Props :
 * - items : [{ to, label, mono }] ; le dernier element, sans `to`, est la page courante
 *   (aria-current="page") ; `mono` l'affiche en police a chasse fixe (references).
 */
export default function Breadcrumbs({ items }) {
  return (
    <nav className="crumbs-nav" aria-label={tr("Fil d’Ariane")}>
      <ol className="crumbs">
        {items.map((it, i) => (
          <li key={it.to || it.label}>
            {i > 0 && <ChevronRight aria-hidden="true" />}
            {it.to ? (
              <Link to={it.to}>{it.label}</Link>
            ) : (
              <span className={it.mono ? "mono" : undefined} aria-current="page">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
