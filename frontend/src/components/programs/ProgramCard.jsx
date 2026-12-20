import { Link } from "react-router-dom";
import { plural } from "../../utils/format";
import { offerSummary } from "../../utils/rewards";
import KindTag from "./KindTag";
import RewardIcon from "../rewards/RewardIcon";
import { Avatar } from "../ui/Chips";
import { tr } from "../../i18n";

/**
 * Carte d'un programme (accueil, liste des programmes) : toute la carte est un lien.
 *
 * Props : program (ligne de /api/programs/ : org, kind_label, name, description,
 * primary_domain, report_count, reward, slug).
 */
export default function ProgramCard({ program }) {
  const offer = offerSummary(program.reward);
  return (
    <Link className="card card-link" to={`/programmes/${program.slug}`}>
      <div className="row between">
        <div className="org-line">
          <Avatar avatar={program.org.avatar} initials={program.org.initials} org />
          {program.org.name}
        </div>
        <KindTag kind={program.kind} />
      </div>
      <h3 className="prog-title mt-3">{program.name}</h3>
      <p className="muted small mt-1">{program.description}</p>
      <div className="row row-s small mt-3">
        <RewardIcon type={program.reward?.type} />
        {offer ? <strong>{offer}</strong> : <span className="muted">{tr("Points seulement")}</span>}
        {program.reward?.type === "money" && (
          <span className="chip st-valid">{tr("Argent réel")}</span>
        )}
      </div>
      <div className="prog-meta">
        <span className="mono" title={program.primary_domain}>
          {program.primary_domain}
        </span>
        <span className="nowrap">{plural(program.report_count, "rapport")}</span>
      </div>
    </Link>
  );
}
