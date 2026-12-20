import { Award, Banknote, Gift, Medal } from "lucide-react";
import { REWARD_TYPE } from "../../utils/constants";
import { tr } from "../../i18n";

const ICONS = { none: Medal, certificate: Award, gift: Gift, money: Banknote };

/** Pictogramme d'un type de recompense ; decoratif, un libelle l'accompagne toujours. */
export default function RewardIcon({ type = "none", size = 18 }) {
  const Icon = ICONS[type] ?? Medal;
  return (
    <span className={`reward-ic ${type}`} aria-hidden="true">
      <Icon size={size} />
    </span>
  );
}

/** Pictogramme, libelle et, pour une prime, la mention « Argent réel ». */
export function RewardTitle({ type = "none", children }) {
  return (
    <div className="row row-s">
      <RewardIcon type={type} size={22} />
      <strong>{children || REWARD_TYPE[type]}</strong>
      {type === "money" && <span className="chip st-valid">{tr("Argent réel")}</span>}
    </div>
  );
}
