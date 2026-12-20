import { Loader2 } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Indicateur de chargement generique (quand la forme du contenu n'est pas connue).
 * Fichier a part : il sert au chunk d'entree (Suspense du routeur), qui n'embarque ainsi
 * ni les squelettes ni les etats vides et d'erreur de Feedback.jsx.
 */
export function PageLoader() {
  return (
    <div className="loader-page" role="status">
      <Loader2 aria-hidden="true" />
      <span className="sr-only">{tr("Chargement…")}</span>
    </div>
  );
}
