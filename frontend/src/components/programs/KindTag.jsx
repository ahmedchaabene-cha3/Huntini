import { Bot, Braces, CircuitBoard, Globe, Smartphone } from "lucide-react";
import { KINDS } from "../../utils/constants";

const ICONS = { web: Globe, api: Braces, mobile: Smartphone, embedded: CircuitBoard, ai: Bot };
const LABELS = Object.fromEntries(KINDS.map((k) => [k.value, k.label]));

/** Type de cible d'un programme : pictogramme et libelle. */
export default function KindTag({ kind }) {
  const Icon = ICONS[kind] ?? Globe;
  return (
    <span className="tag kind-tag">
      <Icon size={14} aria-hidden="true" />
      {LABELS[kind] ?? kind}
    </span>
  );
}
