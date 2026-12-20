import { SEVERITIES } from "../../utils/constants";
import { formatDT } from "../../utils/format";
import { SeverityChip } from "../ui/Chips";
import { RewardTitle } from "./RewardIcon";
import { tr } from "../../i18n";

/**
 * Detail de la recompense proposee par un programme (contenu d'une carte).
 * Props : reward ({ type, details, amounts }) ; highlight : gravite mise en avant.
 */
export default function RewardOffer({ reward, highlight }) {
  const type = reward?.type || "none";
  return (
    <div className="stack-s">
      <RewardTitle type={type} />
      {type === "money" &&
        SEVERITIES.map((s) => (
          <div key={s.value} className={`row between pts-row${highlight === s.value ? " on" : ""}`}>
            <SeverityChip value={s.value} />
            {reward.amounts[s.value] ? (
              <strong className="mono small">{formatDT(reward.amounts[s.value])}</strong>
            ) : (
              <span className="small muted">{tr("Points seulement")}</span>
            )}
          </div>
        ))}
      {reward?.details && <p className="small">{reward.details}</p>}
      <p className="micro muted">
        {{
          none: tr("Ce programme ne propose ni argent, ni cadeau, ni attestation."),
          money: tr(
            "En dinars tunisiens, en plus des points. Versé directement par l’organisation.",
          ),
        }[type] ?? tr("Pour chaque faille validée, en plus des points.")}
      </p>
    </div>
  );
}
