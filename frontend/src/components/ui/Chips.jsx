import HunterAvatar from "../hunter/HunterAvatar";
import { PROGRAM_STATUSES, REWARD_STATUSES, SEVERITY, STATUSES } from "../../utils/constants";

// Chaque pastille porte un libelle : l'information ne repose jamais sur la couleur seule.

export function SeverityChip({ value }) {
  if (!value) return <span className="muted">–</span>;
  return <span className={`chip sev-${value}`}>{SEVERITY[value]?.label ?? value}</span>;
}

export function StatusChip({ value }) {
  return <span className={`chip st-${value}`}>{STATUSES[value] ?? value}</span>;
}

export function ProgramStatusChip({ value }) {
  return <span className={`chip st-${value}`}>{PROGRAM_STATUSES[value] ?? value}</span>;
}

export function RewardChip({ value }) {
  const [label, cls] = REWARD_STATUSES[value] ?? [value, ""];
  return <span className={`chip ${cls}`}>{label}</span>;
}

/** Avatar « Hunter » (avatar : code du dessin) ; a defaut, les initiales. */
export function Avatar({ avatar, initials, org = false, size, system = false }) {
  return (
    <span
      className={`avatar${org ? " org" : ""}${size === "lg" ? " lg" : ""}${system ? " sys" : ""}`}
      aria-hidden="true"
    >
      {avatar ? <HunterAvatar code={avatar} /> : initials}
    </span>
  );
}
