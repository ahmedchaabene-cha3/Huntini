// Pages chargees a la demande (React.lazy) : un chunk par page, plus le layout des espaces
// connectes. Generees a partir de la liste de loaders.js (pages.Home, pages.AppLayout...),
// sans repeter chaque nom : le chunk d'entree reste plus leger.
import { lazy } from "react";
import { loaders } from "./loaders";

export const pages = Object.fromEntries(
  Object.entries(loaders).map(([name, load]) => [name, lazy(load)]),
);
