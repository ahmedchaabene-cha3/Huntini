import { Link } from "react-router-dom";
import { tr } from "../../i18n";

/** Symbole de la charte : viseur d'un perimetre + initiale H. */
export function LogoMark(props) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 11V6a3 3 0 0 1 3-3h5M21 3h5a3 3 0 0 1 3 3v5M29 21v5a3 3 0 0 1-3 3h-5M11 29H6a3 3 0 0 1-3-3v-5" />
      <path d="M11.5 10v12M20.5 10v12M11.5 16h9" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link className="logo" to="/" aria-label={tr("Huntini, accueil")}>
      <LogoMark />
      Huntini
    </Link>
  );
}
