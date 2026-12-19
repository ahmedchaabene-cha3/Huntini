import { Link } from "react-router-dom";
import { plural } from "../../utils/format";
import { Avatar } from "../ui/Chips";

/**
 * Carte d'un programme (accueil, liste des programmes) : toute la carte est un lien.
 *
 * Props : program (ligne de /api/programs/ : org, kind_label, name, description,
 * primary_domain, report_count, slug).
 */
export default function ProgramCard({ program }) {
  return (
    <Link className="card card-link" to={`/programmes/${program.slug}`}>
      <div className="row between">
        <div className="org-line">
          <Avatar initials={program.org.initials} org />
          {program.org.name}
        </div>
        <span className="tag">{program.kind_label}</span>
      </div>
      <h3 className="prog-title mt-3">{program.name}</h3>
      <p className="muted small mt-1">{program.description}</p>
      <div className="prog-meta">
        <span className="mono" title={program.primary_domain}>
          {program.primary_domain}
        </span>
        <span className="nowrap">{plural(program.report_count, "rapport")}</span>
      </div>
    </Link>
  );
}
