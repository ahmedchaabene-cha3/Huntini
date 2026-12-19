import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import ErrorScreen from "./ErrorScreen";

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
  useDocumentTitle(notFound ? "Page introuvable" : "Erreur");

  useEffect(() => {
    if (import.meta.env.DEV) console.error(error);
  }, [error]);

  if (notFound) {
    return (
      <ErrorScreen
        notFound
        title="Hors périmètre"
        message="Cette page n’existe pas. Contrairement à une faille, inutile de chercher plus loin."
      />
    );
  }
  return (
    <ErrorScreen
      title={chunk ? "Connexion interrompue" : "Cette page a rencontré un problème"}
      message={
        chunk
          ? "Une partie du site n’a pas pu être téléchargée (connexion perdue ou nouvelle version en ligne). Rechargez la page."
          : "Une erreur inattendue empêche l’affichage de cette page. Réessayez ; si le problème persiste, signalez-le-nous depuis la page Contact."
      }
    />
  );
}
