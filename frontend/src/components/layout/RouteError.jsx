import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import ErrorScreen from "./ErrorScreen";
import { tr } from "../../i18n";

// Erreur levee quand un chunk de page ne peut plus etre telecharge (reseau coupe,
// ou nouvelle version deployee pendant la navigation).
const CHUNK_ERROR =
  /dynamically imported module|Importing a module script failed|error loading dynamically/i;

/**
 * errorElement du routeur : remplace la page qui a echoue (erreur de rendu, chunk
 * introuvable, 404 du routeur) par un ecran d'erreur, sans trace technique.
 */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const chunk = CHUNK_ERROR.test(error?.message || "");
  useDocumentTitle(notFound ? tr("Page introuvable") : tr("Erreur"));

  useEffect(() => {
    if (import.meta.env.DEV) console.error(error);
  }, [error]);

  if (notFound) {
    return (
      <ErrorScreen
        notFound
        title={tr("Hors périmètre")}
        message={tr(
          "Cette page n’existe pas. Contrairement à une faille, inutile de chercher plus loin.",
        )}
      />
    );
  }
  return (
    <ErrorScreen
      title={chunk ? tr("Connexion interrompue") : tr("Cette page a rencontré un problème")}
      message={
        chunk
          ? tr(
              "Une partie du site n’a pas pu être téléchargée (connexion perdue ou nouvelle version en ligne). Rechargez la page.",
            )
          : tr(
              "Une erreur inattendue empêche l’affichage de cette page. Réessayez ; si le problème persiste, signalez-le-nous depuis la page Contact.",
            )
      }
    />
  );
}
