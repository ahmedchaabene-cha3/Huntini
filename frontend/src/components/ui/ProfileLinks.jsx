import { ExternalLink, Mail } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Liens publics d'un profil ; ceux qui ne sont pas renseignes sont omis.
 *
 * Props : links ([libelle, url][]), email (adresse de contact facultative)
 * Liens saisis par les utilisateurs : nouvel onglet, sans acces a la page d'origine (noopener).
 */
export default function ProfileLinks({ links, email, className = "" }) {
  const shown = links.filter(([, url]) => url);
  if (!shown.length && !email) return null;
  return (
    <div className={`row ${className}`.trim()}>
      {shown.map(([label, url]) => (
        <a
          key={label}
          className="btn btn-secondary btn-sm"
          href={url}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {label}
          <ExternalLink size={14} aria-hidden="true" />
          <span className="sr-only"> {tr("(nouvel onglet)")}</span>
        </a>
      ))}
      {email && (
        <a className="btn btn-secondary btn-sm" href={`mailto:${email}`}>
          <Mail size={14} aria-hidden="true" />
          {email}
        </a>
      )}
    </div>
  );
}
