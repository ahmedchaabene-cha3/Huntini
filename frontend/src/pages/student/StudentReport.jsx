import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Gavel } from "lucide-react";
import ReportView from "../../components/reports/ReportView";
import HunterSays from "../../components/hunter/HunterSays";
import RewardPanel from "../../components/rewards/RewardPanel";
import Button from "../../components/ui/Button";
import { SeverityChip, StatusChip } from "../../components/ui/Chips";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { Counter } from "../../components/ui/Field";
import Notice from "../../components/ui/Notice";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { reportApi } from "../../services/endpoints";
import { offerFor } from "../../utils/rewards";
import { isValidated } from "../../utils/constants";
import { tr } from "../../i18n";

const DISPUTE_CHIP = { open: "st-review", overturned: "st-valid" };

function DisputePanel({ report, setReport }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reasonRef = useRef(null);

  // Le formulaire s'ouvre sur action explicite de l'utilisateur : on y place le focus.
  useEffect(() => {
    if (open) reasonRef.current?.focus();
  }, [open]);

  if (report.dispute) {
    const d = report.dispute;
    return (
      <div className="card stack">
        <div className="row row-s">
          <Gavel size={18} aria-hidden="true" />
          <h2 className="h3">{tr("Contestation")}</h2>
        </div>
        <div className="row between small">
          <span className="muted">{tr("État")}</span>
          <span className={`chip ${DISPUTE_CHIP[d.status] || "st-refused"}`}>{d.status_label}</span>
        </div>
        <p className="small muted">« {d.reason} »</p>
        {d.resolution_note && (
          <Notice tone="info">
            <strong>{tr("Décision :")}</strong> {d.resolution_note}
          </Notice>
        )}
      </div>
    );
  }
  if (!report.permissions.can_dispute) return null;

  async function send(e) {
    e.preventDefault();
    if (reason.trim().length < 20) {
      setError(tr("Expliquez votre contestation (20 caractères minimum)."));
      reasonRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      setReport(await reportApi.dispute(report.id, reason.trim()));
      toast.success(tr("Contestation envoyée à l’équipe Huntini."));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card stack">
      <h2 className="h3">{tr("Vous n’êtes pas d’accord ?")}</h2>
      <p className="small muted">
        {tr(
          "Une seule contestation par rapport. L’équipe Huntini arbitre et sa décision est définitive.",
        )}
      </p>
      {!open ? (
        <Button variant="secondary" icon={Gavel} onClick={() => setOpen(true)}>
          {tr("Contester la décision")}
        </Button>
      ) : (
        <form className="stack" onSubmit={send}>
          <label className="field" htmlFor="dispute-reason">
            <span className="lab">
              <span>{tr("Motif")}</span>
              <Counter value={reason} max={2000} />
            </span>
            <textarea
              id="dispute-reason"
              ref={reasonRef}
              className="input"
              maxLength={2000}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "dispute-reason-err" : undefined}
            />
            {error && (
              <span className="err" id="dispute-reason-err" role="alert">
                {error}
              </span>
            )}
          </label>
          <div className="row">
            <Button type="submit" loading={busy}>
              {tr("Envoyer")}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              {tr("Annuler")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function StudentReport() {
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
  useDocumentTitle(report ? report.ref : tr("Rapport"));

  if (loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;

  const offer = offerFor(report.reward_offer, report.severity_estimated);
  const validated = isValidated(report.status);
  return (
    <ReportView
      report={report}
      setReport={setData}
      crumbs={[{ to: "/etudiant/rapports", label: tr("Mes rapports") }]}
      followNote={tr("Points attribués à la validation")}
      side={
        <>
          {validated && (
            <HunterSays mood="party">
              {tr("Signal confirmé, bien joué ! +")}
              {report.points} {tr("points pour vous.")}
            </HunterSays>
          )}
          <div className="card stack">
            <h2 className="h3">{tr("Résumé")}</h2>
            <div className="kv">
              <div>
                <span>{tr("Programme")}</span>
                <Link to={`/programmes/${report.program.slug}`}>{report.program.name}</Link>
              </div>
              <div>
                <span>{tr("Gravité estimée")}</span>
                <SeverityChip value={report.severity_estimated} />
              </div>
              {report.severity_final && (
                <div>
                  <span>{tr("Gravité retenue")}</span>
                  <SeverityChip value={report.severity_final} />
                </div>
              )}
              <div>
                <span>{tr("Statut")}</span>
                <StatusChip value={report.status} />
              </div>
              <div>
                <span>{validated ? tr("Points obtenus") : tr("Points possibles")}</span>
                <span className={`mono${validated ? " pts-pos" : ""}`}>
                  {validated ? `+${report.points}` : `${report.potential_points}`} pts
                </span>
              </div>
              {offer && ["new", "review"].includes(report.status) && (
                <div>
                  <span>{tr("Récompense possible")}</span>
                  <span>{offer}</span>
                </div>
              )}
            </div>
          </div>
          <RewardPanel report={report} setReport={setData} />
          <DisputePanel report={report} setReport={setData} />
        </>
      }
    />
  );
}
