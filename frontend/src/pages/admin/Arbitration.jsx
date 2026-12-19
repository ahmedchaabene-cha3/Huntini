import { useState } from "react";
import { useParams } from "react-router-dom";
import { RotateCcw, ShieldCheck } from "lucide-react";
import ReportView from "../../components/reports/ReportView";
import Button from "../../components/ui/Button";
import { StatusChip } from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";
import { timeAgo } from "../../utils/format";

export default function Arbitration() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => adminApi.dispute(id), [id], {
    revalidateOnFocus: true,
  });
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Arbitrage d’un litige");

  if (loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;
  const { dispute, report } = data;

  function ask(decision) {
    if (!note.trim()) {
      setNoteError("Motivez la décision : elle est transmise aux deux parties.");
      document.getElementById("arb-note")?.focus();
      return;
    }
    setPending(decision);
  }

  async function resolve() {
    setBusy(true);
    try {
      setData(await adminApi.resolveDispute(dispute.id, { decision: pending, note }));
      toast.success(
        pending === "overturned"
          ? "Rapport rouvert : l’organisation doit le requalifier."
          : "Décision maintenue.",
      );
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const side = (
    <div className="card stack">
      <h2 className="h3">Arbitrage</h2>
      <div className="kv">
        <div>
          <span>Décision contestée</span>
          <StatusChip value={dispute.contested_status} />
        </div>
        <div>
          <span>Ouvert</span>
          <span>{timeAgo(dispute.created_at)}</span>
        </div>
      </div>
      <Notice tone="info">
        <strong>Motif de {report.author} :</strong> {dispute.reason}
      </Notice>
      {dispute.status === "open" ? (
        <>
          <label className="field" htmlFor="arb-note">
            <span className="lab">Motivation de la décision</span>
            <textarea
              id="arb-note"
              className="input textarea-m"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setNoteError("");
              }}
              aria-invalid={noteError ? "true" : undefined}
              aria-describedby={noteError ? "arb-note-err" : undefined}
            />
            {noteError && (
              <span className="err" id="arb-note-err" role="alert">
                {noteError}
              </span>
            )}
          </label>
          <Button block icon={RotateCcw} onClick={() => ask("overturned")}>
            Rouvrir le rapport
          </Button>
          <Button variant="secondary" block icon={ShieldCheck} onClick={() => ask("upheld")}>
            Maintenir la décision
          </Button>
        </>
      ) : (
        <Notice tone="ok">
          <strong>{dispute.status_label}.</strong> {dispute.resolution_note}
        </Notice>
      )}
      <ConfirmDialog
        open={!!pending}
        busy={busy}
        onConfirm={resolve}
        onClose={() => setPending(null)}
        title={pending === "overturned" ? "Rouvrir le rapport ?" : "Maintenir la décision ?"}
        confirmLabel={pending === "overturned" ? "Rouvrir" : "Maintenir"}
      >
        <p>
          {pending === "overturned"
            ? "Le rapport repasse « En analyse » : l’organisation devra le qualifier à nouveau."
            : "La décision de l’organisation devient définitive."}
        </p>
      </ConfirmDialog>
    </div>
  );

  return (
    <ReportView
      report={report}
      setReport={(fn) =>
        setData((d) => ({ ...d, report: typeof fn === "function" ? fn(d.report) : fn }))
      }
      crumbs={[{ to: "/administration/litiges", label: "Litiges" }]}
      side={side}
    />
  );
}
