import { Link } from "react-router-dom";
import { LogoMark } from "../ui/Logo";

const COLUMNS = [
  [
    "Plateforme",
    [
      ["/programmes", "Programmes"],
      ["/classement", "Classement"],
      ["/comment-ca-marche", "Comment ça marche"],
      ["/guides", "Guides"],
    ],
  ],
  [
    "Huntini",
    [
      ["/a-propos", "À propos"],
      ["/contact", "Contact"],
      ["/contact?sujet=security", "Signaler une faille de Huntini"],
    ],
  ],
  [
    "Légal",
    [
      ["/mentions-legales", "Mentions légales"],
      ["/comment-ca-marche#regles", "Règles d’engagement"],
    ],
  ],
];

/** Pied de page commun a toutes les pages (liens du sitemap). */
export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="stack">
          <Link className="logo" to="/" aria-label="Huntini, accueil">
            <LogoMark />
            Huntini
          </Link>
          <p>
            Le bug bounty universitaire : un cadre légal pour apprendre, des rapports utiles pour
            les organisations locales.
          </p>
        </div>
        {COLUMNS.map(([title, links]) => (
          <nav key={title} aria-label={`Pied de page : ${title}`}>
            <h2>{title}</h2>
            <ul>
              {links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="legal">
          <span>© {new Date().getFullYear()} Huntini — Ahmed Chaabene et Youssef Feki</span>
        </div>
      </div>
    </footer>
  );
}
