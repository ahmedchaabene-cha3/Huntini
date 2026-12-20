// Composants metier partages : bareme, perimetre, regles, workflow d'un rapport.
import { useState } from "react";
import {
  Ban,
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Copy as Dup,
  Crosshair,
  Globe,
  X,
} from "lucide-react";
import { SEVERITIES } from "../../utils/constants";
import { hostMatches } from "../../utils/scope";
import { SeverityChip } from "./Chips";
import { tr } from "../../i18n";

/** Bareme compact (barre laterale) ; `highlight` met en avant la gravite choisie. */
export function PointsCompact({ highlight }) {
  return (
    <div className="stack-s">
      {SEVERITIES.map((s) => (
        <div key={s.value} className={`row between pts-row${highlight === s.value ? " on" : ""}`}>
          <SeverityChip value={s.value} />
          <span className="mono small">{s.points} pts</span>
        </div>
      ))}
    </div>
  );
}

/** Bareme detaille avec exemples (accueil, comment ca marche). */
export function PointsScale() {
  return (
    <div className="scale">
      {SEVERITIES.map((s) => (
        <div key={s.value} className="scale-row">
          <SeverityChip value={s.value} />
          <span className="muted">{s.examples}</span>
          <strong>{s.points} pts</strong>
        </div>
      ))}
    </div>
  );
}

/** Globe pour un domaine, viseur pour une cible nommee (firmware, agent IA). */
function TargetIcon({ name }) {
  const Icon = /^[\w*.-]+\.[a-z]{2,}$/.test(name) ? Globe : Crosshair;
  return <Icon size={16} aria-hidden="true" />;
}

/** Liste de cibles ; `hostHit` surligne le domaine qui correspond a la saisie. */
export function ScopeList({ items, out = false, hostHit }) {
  const [copied, setCopied] = useState(null);
  if (!items?.length) return <p className="muted small">{tr("Aucune cible.")}</p>;
  return (
    <div>
      {items.map((d) => {
        const hit = hostHit && hostMatches(hostHit, d);
        return (
          <div key={d} className={`scope-item${out ? " out" : ""}${hit && !out ? " hit" : ""}`}>
            {out ? (
              <Ban size={16} aria-hidden="true" />
            ) : hit ? (
              <CircleCheck size={16} aria-hidden="true" />
            ) : (
              <TargetIcon name={d} />
            )}
            <span>{d}</span>
            {navigator.clipboard && (
              <button
                type="button"
                className="copy"
                aria-label={tr("Copier {0}", d)}
                title={tr("Copier")}
                onClick={() =>
                  navigator.clipboard.writeText(d).then(() => {
                    setCopied(d);
                    setTimeout(() => setCopied(null), 1500);
                  })
                }
              >
                {copied === d ? <Check size={14} /> : <Copy size={14} />}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Checklist({ items, negative = false }) {
  return (
    <ul className={`checklist${negative ? " no" : ""}`}>
      {items.map((t) => (
        <li key={t}>
          {negative ? <X size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

const MAIN = ["new", "review", "valid", "fixed"];
const LABEL = {
  new: tr("Nouveau"),
  review: tr("En analyse"),
  valid: tr("Validé"),
  fixed: tr("Corrigé"),
  refused: tr("Refusé"),
  duplicate: tr("Doublon"),
};

/** Suivi du rapport. Refuse/Doublon remplacent "Validé" et terminent le parcours. */
export function Workflow({ status }) {
  const terminalBad = status === "refused" || status === "duplicate";
  const steps = terminalBad ? ["new", "review", status] : MAIN;
  const current = steps.indexOf(status);
  return (
    <ol className="workflow" aria-label={tr("Étapes du rapport")}>
      {steps.map((s, i) => {
        let cls = "";
        if (i < current) cls = "done";
        else if (i === current)
          cls = s === "refused" ? "end-bad" : s === "duplicate" ? "end-dup" : "now";
        return (
          <li key={s} className="row row-s nowrap-row">
            {i > 0 && (
              <span className="wf-arrow" aria-hidden="true">
                <ChevronRight size={16} />
              </span>
            )}
            <span className={`wf-step ${cls}`} aria-current={i === current ? "step" : undefined}>
              {i < current && <Check aria-hidden="true" />}
              {s === "refused" && i === current && <X aria-hidden="true" />}
              {s === "duplicate" && i === current && <Dup aria-hidden="true" />}
              {LABEL[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
