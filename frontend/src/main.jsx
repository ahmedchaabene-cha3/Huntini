import { loadLanguage } from "./i18n";
import "./styles/global.css";

// Le dictionnaire d'abord, puis l'application : ses modules traduisent des textes des leur import.
// Dictionnaire indisponible (connexion perdue) : le site s'ouvre en francais.
loadLanguage()
  .catch(() => {})
  .then(() => import("./start"));
