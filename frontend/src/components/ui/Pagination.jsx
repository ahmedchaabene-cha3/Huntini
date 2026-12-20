import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageWindow } from "../../utils/pagination";
import { tr } from "../../i18n";

/**
 * Pagination accessible : <nav> nommee, boutons Precedent / Suivant et numeros de page
 * (la page courante porte aria-current="page"). N'affiche rien s'il n'y a qu'une page.
 *
 * Props : page, pages, onChange(numero), label (nom de la navigation, defaut "Pagination").
 */
export default function Pagination({ page, pages, onChange, label = "Pagination" }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="pagination" aria-label={label}>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        <span className="hide-s">{tr("Précédent")}</span>
        <span className="sr-only">
          {" "}
          {tr("(page")} {page - 1})
        </span>
      </button>
      <ul>
        {pageWindow(page, pages).map((p, i) =>
          p === "…" ? (
            <li key={`gap-${i}`} className="pagination-gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                className="pagination-page"
                aria-current={p === page ? "page" : undefined}
                aria-label={tr("Page {0} sur {1}", p, pages)}
                onClick={() => onChange(p)}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <span className="hide-s">{tr("Suivant")}</span>
        <span className="sr-only">
          {" "}
          {tr("(page")} {page + 1})
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
