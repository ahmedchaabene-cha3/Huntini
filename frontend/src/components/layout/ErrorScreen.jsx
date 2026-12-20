import { AlertTriangle, Compass, Home, RotateCcw } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Ecran d'erreur dans la charte, sans aucune trace technique pour l'utilisateur.
 * Fonctionne hors du routeur (liens <a href>), pour servir aussi a l'ErrorBoundary globale.
 *
 * Props :
 * - title, message : textes affiches ; notFound : pictogramme « hors périmètre »
 * - onRetry : action du bouton « Réessayer » (par defaut : recharger la page)
 * - fullPage : occupe toute la fenetre (erreur survenue hors de la mise en page)
 */
export default function ErrorScreen({
  title,
  message,
  notFound = false,
  onRetry,
  fullPage = false,
}) {
  const Icon = notFound ? Compass : AlertTriangle;
  return (
    <main className={`error-screen${fullPage ? " full" : ""}`}>
      <div className="card empty" role="alert">
        <span className="ico">
          <Icon aria-hidden="true" />
        </span>
        <h1 className="empty-title">{title}</h1>
        <p className="muted small">{message}</p>
        <div className="row center">
          {!notFound && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRetry || (() => window.location.reload())}
            >
              <RotateCcw size={16} aria-hidden="true" />
              {tr("Réessayer")}
            </button>
          )}
          <a className={`btn ${notFound ? "btn-primary" : "btn-secondary"}`} href="/">
            <Home size={16} aria-hidden="true" />
            {tr("Retour à l’accueil")}
          </a>
        </div>
      </div>
    </main>
  );
}
