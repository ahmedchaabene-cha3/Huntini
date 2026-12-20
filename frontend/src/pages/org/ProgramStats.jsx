import { useParams } from "react-router-dom";
import { SeverityChip } from "../../components/ui/Chips";
import { ErrorState, SkeletonStats, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { orgApi } from "../../services/endpoints";
import { formatDays } from "../../utils/format";
import { tr } from "../../i18n";

const SEV_CLASS = {
  critical: "fill-critical",
  high: "fill-high",
  medium: "fill-medium",
  low: "fill-low",
};

/** Barres horizontales en CSS (pas de bibliotheque de graphiques). */
function Bars({ rows, fillClass, labelOf }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div key={r.value} className="bar-row">
          <span>{labelOf ? labelOf(r) : r.label}</span>
          <div className="track" role="img" aria-label={`${r.label} : ${r.count}`}>
            <div
              className={`fill ${fillClass?.(r) || ""}`}
              style={{ width: `${(r.count / max) * 100}%` }}
            />
          </div>
          <span className="num">{r.count}</span>
        </div>
      ))}
    </div>
  );
}

/** Extension : statistiques d'un programme (barres en CSS, sans bibliotheque de graphiques). */
export default function ProgramStats() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => orgApi.stats(id), [id]);
  useDocumentTitle(data ? tr("Statistiques · {0}", data.program.name) : tr("Statistiques"));

  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;
  return (
    <>
      <PageHeader
        title={tr("Statistiques du programme")}
        tag="Extension"
        crumbs={[
          { to: "/organisation/programmes", label: tr("Mes programmes") },
          ...(data
            ? [{ to: `/organisation/programmes/${data.program.id}`, label: data.program.name }]
            : []),
          { label: tr("Statistiques") },
        ]}
      />
      {loading ? (
        <>
          <SkeletonStats n={4} />
          <SkeletonTable />
        </>
      ) : (
        <>
          <div className="grid g4">
            <StatCard value={data.total} label={tr("rapports reçus")} accent />
            <StatCard value={data.researchers} label={tr("chercheurs")} />
            <StatCard value={data.points_awarded} label={tr("points attribués")} />
            <StatCard value={formatDays(data.avg_delay_days)} label={tr("délai moyen")} />
          </div>
          <div className="grid g2">
            <div className="card stack">
              <h2>{tr("Par statut")}</h2>
              <Bars rows={data.by_status} />
            </div>
            <div className="card stack">
              <h2>{tr("Failles validées par gravité")}</h2>
              <Bars
                rows={data.by_severity}
                fillClass={(r) => SEV_CLASS[r.value]}
                labelOf={(r) => <SeverityChip value={r.value} />}
              />
            </div>
          </div>
          <div className="card stack">
            <h2>{tr("Types de faille les plus signalés")}</h2>
            {data.by_owasp.length ? (
              <Bars
                rows={data.by_owasp.map((r) => ({ ...r, label: `${r.value} · ${r.label}` }))}
                fillClass={() => "fill-ink"}
              />
            ) : (
              <p className="muted small">{tr("Pas encore de rapport.")}</p>
            )}
          </div>
        </>
      )}
    </>
  );
}
