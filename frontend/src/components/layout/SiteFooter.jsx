import { Link } from "react-router-dom";
import { LogoMark } from "../ui/Logo";
import { tr } from "../../i18n";

const COLUMNS = [
  [
    tr("Plateforme"),
    [
      ["/programmes", tr("Programmes")],
      ["/classement", tr("Classement")],
      ["/comment-ca-marche", tr("Comment ça marche")],
      ["/guides", "Guides"],
      ["/apprendre", tr("Academy (bientôt)")],
    ],
  ],
  [
    "Huntini",
    [
      ["/a-propos", tr("À propos")],
      ["/contact", "Contact"],
      ["/contact?sujet=security", tr("Signaler une faille de Huntini")],
    ],
  ],
  [
    tr("Légal"),
    [
      ["/mentions-legales", tr("Mentions légales")],
      ["/comment-ca-marche#regles", tr("Règles d’engagement")],
    ],
  ],
];

/** Pied de page commun a toutes les pages (liens du sitemap). */
export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="stack">
          <Link className="logo" to="/" aria-label={tr("Huntini, accueil")}>
            <LogoMark />
            Huntini
          </Link>
          <p>
            {tr(
              "Le bug bounty universitaire : un cadre légal pour apprendre, des rapports utiles pour les organisations locales.",
            )}
          </p>
        </div>
        {COLUMNS.map(([title, links]) => (
          <nav key={title} aria-label={tr("Pied de page : {0}", title)}>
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
