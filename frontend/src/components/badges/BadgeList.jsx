import { Award } from "lucide-react";
import { tr } from "../../i18n";

/**
 * Liste des badges (profil public et page « Mes badges »).
 *
 * Props : badges : [{ code, label, description, earned, progress (0 a 1) }]
 */
export default function BadgeList({ badges }) {
  return (
    <ul className="stack">
      {badges.map((b) => {
        const pct = Math.round(b.progress * 100);
        return (
          <li key={b.code} className={`badge-card${b.earned ? " earned" : ""}`}>
            <span className="badge-ico">
              <Award size={22} aria-hidden="true" />
            </span>
            <div className="grow">
              <div className="row between">
                <strong className="small">{b.label}</strong>
                {b.earned ? (
                  <span className="chip st-valid">{tr("Obtenu")}</span>
                ) : (
                  <span className="micro muted">{tr("À débloquer")}</span>
                )}
              </div>
              <div className="micro muted">{b.description}</div>
              {!b.earned && b.progress > 0 && (
                <div
                  className="progress"
                  role="progressbar"
                  aria-label={tr("Progression du badge {0}", b.label)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                >
                  <span style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
