import { useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Copy, PlayCircle, Wrench, X } from "lucide-react";
import ReportView from "../../components/reports/ReportView";
import { PointsCompact } from "../../components/ui/Bounty";
import Button from "../../components/ui/Button";
import { SeverityChip, StatusChip } from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { reportApi } from "../../services/endpoints";
import { SEVERITIES, SEVERITY } from "../../utils/constants";

const CONFIRM = {
  refused: {
    title: "Refuser ce rapport ?",
    label: "Refuser",
    tone: "danger",
    text: "Aucun point ne sera attribué. L’étudiant pourra contester la décision auprès de l’équipe Huntini.",
  },
  duplicate: {
    title: "Classer en doublon ?",
    label: "Classer en doublon",
    tone: "danger",
    text: "La faille a déjà été signalée. Indiquez si possible le rapport d’origine en commentaire.",
  },
  valid: { title: "Valider la faille ?", label: "Valider", tone: "success", text: "" },
  fixed: {
    title: "Marquer comme corrigée ?",
    label: "Confirmer la correction",
    tone: "primary",
    text: "L’étudiant sera informé que la faille est corrigée.",
  },
};

function QualificationPanel({ report, setReport }) {
  const toast = useToast();
  const [severity, setSeverity] = useState(report.severity_final || report.severity_estimated);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(null);
  const t = report.permissions.transitions;

  async function apply(status) {
    setBusy(status);
    try {
      const updated = await reportApi.transition(report.id, { status, severity, note });
      setReport(updated);
      setNote("");
      toast.success(
        {
          review: "Rapport pris en charge.",
          valid: `Faille validée : ${updated.points} points crédités à ${report.author}.`,
          refused: "Rapport refusé.",
          duplicate: "Rapport classé en doublon.",
          fixed: "Faille marquée comme corrigée.",
        }[status],
      );
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
      setPending(null);
    }
  }

  const c = pending && CONFIRM[pending];
  return (
    <div className="card stack">
      <h2 className="h3">Qualification</h2>
      {t.includes("review") && (
        <>
          <p className="small muted">
            Prenez le rapport en charge pour signaler à l’étudiant qu’il est en cours d’analyse.
          </p>
          <Button
            block
            icon={PlayCircle}
            loading={busy === "review"}
            onClick={() => apply("review")}
          >
            Prendre en charge
          </Button>
        </>
      )}
      {t.includes("valid") && (
        <>
          <label className="field" htmlFor="final-sev">
            <span className="lab">Gravité retenue</span>
            <select
              id="final-sev"
              className="input"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              {SEVERITIES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                  {s.value === report.severity_estimated ? " (estimée)" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="row between small" aria-live="polite">
            <span className="muted">Points attribués à {report.author}</span>
            <strong className="mono">{SEVERITY[severity].points} pts</strong>
          </div>
          <label className="field" htmlFor="qual-note">
            <span className="lab">
              <span>
                Message à l’étudiant <span className="opt">(facultatif)</span>
              </span>
            </span>
            <textarea
              id="qual-note"
              className="input textarea-xs"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={4000}
            />
          </label>
          <div className="stack">
            <Button
              variant="success"
              block
              icon={Check}
              onClick={() => setPending("valid")}
              disabled={!!busy}
            >
              Valider la faille
            </Button>
            <div className="grid g2">
              <Button
                variant="danger"
                icon={X}
                onClick={() => setPending("refused")}
                disabled={!!busy}
              >
                Refuser
              </Button>
              <Button
                variant="secondary"
                icon={Copy}
                onClick={() => setPending("duplicate")}
                disabled={!!busy}
              >
                Doublon
              </Button>
            </div>
          </div>
        </>
      )}
      {t.includes("fixed") && (
        <>
          <div className="kv">
            <div>
              <span>Gravité retenue</span>
              <SeverityChip value={report.severity_final} />
            </div>
            <div>
              <span>Points attribués</span>
              <span className="mono pts-pos">+{report.points} pts</span>
            </div>
          </div>
          <Button block icon={Wrench} onClick={() => setPending("fixed")} disabled={!!busy}>
            Marquer comme corrigée
          </Button>
        </>
      )}
      {t.length === 0 && (
        <div className="kv">
          <div>
            <span>Statut final</span>
            <StatusChip value={report.status} />
          </div>
          {report.severity_final && (
            <div>
              <span>Gravité retenue</span>
              <SeverityChip value={report.severity_final} />
            </div>
          )}
          <div>
            <span>Points attribués</span>
            <span className="mono">{report.points} pts</span>
          </div>
          {report.has_dispute && (
            <div>
              <span>Contestation</span>
              <span className="tag">{report.dispute?.status_label}</span>
            </div>
          )}
        </div>
      )}
      <ConfirmDialog
        open={!!pending}
        title={c?.title}
        confirmLabel={c?.label}
        tone={c?.tone}
        busy={!!busy}
        onConfirm={() => apply(pending)}
        onClose={() => setPending(null)}
      >
        {pending === "valid" ? (
          <p>
            {report.author} recevra{" "}
            <strong className="mono">{SEVERITY[severity].points} points</strong> (gravité{" "}
            {SEVERITY[severity].label.toLowerCase()}). Cette décision est définitive.
          </p>
        ) : (
          <p>{c?.text}</p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default function QualifyReport() {
  const { id } = useParams();
  const {
    data: report,
    loading,
    error,
    reload,
    setData,
  } = useAsync(() => reportApi.get(id), [id], {
    revalidateOnFocus: true,
  });
  useDocumentTitle(report ? `Qualifier ${report.ref}` : "Rapport");
  if (loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;
  return (
    <ReportView
      report={report}
      setReport={setData}
      crumbs={[{ to: "/organisation/rapports", label: "Rapports reçus" }]}
      side={
        <>
          <QualificationPanel key={report.status} report={report} setReport={setData} />
          <div className="card stack">
            <h2 className="h3">Barème</h2>
            <PointsCompact highlight={report.severity_final || report.severity_estimated} />
          </div>
        </>
      }
    />
  );
}
