import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "../../components/ui/Feedback";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page introuvable");
  return (
    <main className="wrap band">
      <div className="card">
        <EmptyState
          icon={Compass}
          titleAs="h1"
          title="Hors périmètre"
          action={
            <div className="row center">
              <Link className="btn btn-primary" to="/">
                Retour à l’accueil
              </Link>
              <Link className="btn btn-secondary" to="/programmes">
                Voir les programmes
              </Link>
            </div>
          }
        >
          Cette page n’existe pas. Contrairement à une faille, inutile de chercher plus loin.
        </EmptyState>
      </div>
    </main>
  );
}
