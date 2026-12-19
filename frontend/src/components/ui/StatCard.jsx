import { Link } from "react-router-dom";

/**
 * Carte de statistique (chiffre + libelle) des tableaux de bord.
 *
 * Props :
 * - value : chiffre affiche ; label : libelle sous le chiffre
 * - icon : icone Lucide facultative ; accent : variante sombre mise en avant
 * - to : si fourni, la carte entiere devient un lien
 */
export default function StatCard({ value, label, icon: Icon, accent = false, to }) {
  const body = (
    <>
      {Icon && (
        <span className="ic-wrap">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <div className="v">{value}</div>
      <div className="l">{label}</div>
    </>
  );
  const cls = `card stat${accent ? " accent" : ""}`;
  if (to) {
    return (
      <Link to={to} className={`${cls} card-link`}>
        {body}
      </Link>
    );
  }
  return <div className={cls}>{body}</div>;
}
