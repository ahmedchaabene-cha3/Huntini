import { Link } from "react-router-dom";
import { rewardLabel } from "../../utils/format";
import { RewardChip } from "../ui/Chips";
import RewardIcon from "./RewardIcon";
import { tr } from "../../i18n";

/**
 * Recompenses pas encore confirmees. N'affiche rien si la liste est vide.
 * Props : reports (rapports avec leur recompense), basePath (prefixe des liens), title.
 */
export default function PendingRewards({
  reports,
  basePath,
  title = tr("Récompenses en attente"),
}) {
  if (!reports?.length) return null;
  return (
    <section className="card stack">
      <h2>{title}</h2>
      <ul className="stack">
        {reports.map((r) => (
          <li key={r.id} className="row between">
            <div>
              <Link to={`${basePath}/${r.id}`} className="link-strong">
                {r.title}
              </Link>
              <div className="small muted">
                {r.program.org} · {r.author}
              </div>
            </div>
            <span className="row row-s">
              <RewardIcon type={r.reward.type} />
              <strong className="small">{rewardLabel(r.reward)}</strong>
              <RewardChip value={r.reward.status} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
