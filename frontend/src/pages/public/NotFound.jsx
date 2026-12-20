import { Link } from "react-router-dom";
import Hunter from "../../components/hunter/Hunter";
import { EmptyState } from "../../components/ui/Feedback";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

export default function NotFound() {
  useDocumentTitle(tr("Page introuvable"));
  return (
    <main className="wrap band">
      <div className="card">
        <EmptyState
          art={<Hunter mood="confused" size={150} />}
          titleAs="h1"
          title={tr("Hors périmètre")}
          action={
            <div className="row center">
              <Link className="btn btn-primary" to="/">
                {tr("Retour à l’accueil")}
              </Link>
              <Link className="btn btn-secondary" to="/programmes">
                {tr("Voir les programmes")}
              </Link>
            </div>
          }
        >
          {tr(
            "Hunter a perdu le signal : cette page n’existe pas. Contrairement à une faille, inutile de chercher plus loin.",
          )}
        </EmptyState>
      </div>
    </main>
  );
}
