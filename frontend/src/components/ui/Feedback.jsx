// Etats d'ecran partages : vide, erreur, chargement (spinner et squelettes).
import { Link } from "react-router-dom";
import { AlertTriangle, Loader2, SearchX } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Etat vide (ou de confirmation) avec icone, titre, texte et action.
 *
 * Props :
 * - icon : icone Lucide, ou art : illustration qui la remplace ; title : titre ; children : texte d'explication ; action : bouton/lien
 * - titleAs : balise du titre ("h2" par defaut ; "h3" dans une carte deja titree en h2,
 *   "h1" pour une page entiere) afin de garder une hierarchie de titres correcte.
 */
export function EmptyState({
  icon: Icon = SearchX,
  art,
  title,
  titleAs: Title = "h2",
  children,
  action,
}) {
  return (
    <div className="empty">
      {art || (
        <span className="ico">
          <Icon aria-hidden="true" />
        </span>
      )}
      <Title className="empty-title">{title}</Title>
      {children && <p className="muted small">{children}</p>}
      {action}
    </div>
  );
}

/**
 * Erreur de chargement d'une ressource de l'API.
 *
 * Props : error (ApiError : 404 -> « introuvable »), onRetry (affiche « Réessayer »),
 * titleAs (balise du titre, voir EmptyState).
 */
export function ErrorState({ error, onRetry, titleAs = "h2" }) {
  const notFound = error?.status === 404;
  return (
    <div className="card" role="alert">
      <EmptyState
        icon={AlertTriangle}
        titleAs={titleAs}
        title={notFound ? tr("Page introuvable") : tr("Chargement impossible")}
        action={
          notFound ? (
            <Link className="btn btn-secondary" to="/">
              {tr("Retour à l’accueil")}
            </Link>
          ) : (
            onRetry && (
              <button type="button" className="btn btn-secondary" onClick={onRetry}>
                {tr("Réessayer")}
              </button>
            )
          )
        }
      >
        {notFound ? tr("Cette ressource n’existe pas ou vous n’y avez pas accès.") : error?.message}
      </EmptyState>
    </div>
  );
}

export { PageLoader } from "./PageLoader";

/**
 * Conteneur commun des squelettes : annonce « Chargement… » aux lecteurs d'ecran une seule
 * fois ; les formes grises elles-memes sont decoratives (aria-hidden).
 */
function Skeleton({ className = "", children }) {
  return (
    <div className={className} role="status">
      <span className="sr-only">{tr("Chargement…")}</span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

const lines = (n, start = 90) =>
  Array.from({ length: n }, (_, i) => (
    <div key={i} className="skeleton sk-line" style={{ width: `${start - i * 8}%` }} />
  ));

/** Squelette d'une grille de cartes (listes de programmes). Props : n (nombre de cartes). */
export function SkeletonCards({ n = 3 }) {
  return (
    <Skeleton className="grid g3">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skeleton sk-card" />
      ))}
    </Skeleton>
  );
}

/** Squelette d'un tableau. Props : rows (nombre de lignes). */
export function SkeletonTable({ rows = 4 }) {
  return (
    <Skeleton className="card">
      <div className="skeleton sk-title" />
      {lines(rows)}
    </Skeleton>
  );
}

/** Squelette d'une rangee de cartes de statistiques. Props : n (3 ou 4). */
export function SkeletonStats({ n = 3 }) {
  return (
    <Skeleton className={`grid g${n} stats`}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skeleton sk-stat" />
      ))}
    </Skeleton>
  );
}

/**
 * Squelette d'une page de detail (rapport, programme, formulaire) : en-tete, colonne
 * principale et panneau lateral. Props : hero (bandeau gris des pages publiques).
 */
export function SkeletonDetail({ hero = false }) {
  const head = (
    <>
      <div className="skeleton sk-line sk-short" />
      <div className="skeleton sk-h1" />
      <div className="skeleton sk-line sk-mid" />
      {/* Pages publiques : place reservee a la description (evite un decalage de mise en page). */}
      {hero && (
        <>
          <div className="skeleton sk-line sk-desc" />
          <div className="skeleton sk-line sk-desc" />
        </>
      )}
    </>
  );
  return (
    <Skeleton className={hero ? "" : "stack-l"}>
      {hero ? (
        <div className="prose-hero">
          <div className="wrap">{head}</div>
        </div>
      ) : (
        <div>{head}</div>
      )}
      <div className={hero ? "band" : ""}>
        <div className={`split${hero ? " wrap" : ""}`}>
          <div className="stack-l">
            <div className="card">
              <div className="skeleton sk-title" />
              {lines(5)}
            </div>
            <div className="card">
              <div className="skeleton sk-title" />
              {lines(3, 70)}
            </div>
          </div>
          <div className="card">
            <div className="skeleton sk-title" />
            {lines(4, 80)}
          </div>
        </div>
      </div>
    </Skeleton>
  );
}

/** Petit indicateur de chargement pour les boutons (decoratif : le bouton porte aria-busy). */
export function Spinner() {
  return <Loader2 className="spin" size={16} aria-hidden="true" />;
}
