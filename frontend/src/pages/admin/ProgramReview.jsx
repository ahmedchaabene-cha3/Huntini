import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Download, Eye, Send } from "lucide-react";
import { Checklist, ScopeList } from "../../components/ui/Bounty";
import Button from "../../components/ui/Button";
import { Avatar, ProgramStatusChip } from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";

const CHECKS = [
  ["authorization", "Autorisation signée par le responsable du service"],
  ["scope", "Périmètre précis et sans domaine tiers"],
  ["rules", "Règles d’engagement complètes"],
];

export default function ProgramReview() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: p, loading, error, reload } = useAsync(() => adminApi.program(id), [id]);
  const [checks, setChecks] = useState({});
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(null);
  useDocumentTitle(p?.name || "Programme");

  if (loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;

  const allChecked = CHECKS.every(([k]) => checks[k]);
  const pending = p.status === "pending";

  async function decide(decision) {
    if (decision === "changes" && !note.trim()) {
      setNoteError("Précisez la correction attendue.");
      document.getElementById("review-note")?.focus();
      return;
    }
    setBusy(decision);
    try {
      await adminApi.reviewProgram(p.id, { decision, note, checks });
      toast.success(
        decision === "publish"
          ? `« ${p.name} » est publié.`
          : "Demande de correction envoyée à l’organisation.",
      );
      navigate("/administration/programmes");
    } catch (e) {
      toast.error(e.message);
      setBusy(null);
      setConfirm(false);
    }
  }

  return (
    <>
      <PageHeader
        title={p.name}
        crumbs={[
          { to: "/administration/programmes", label: "Programmes à valider" },
          { label: p.name },
        ]}
        actions={
          p.status === "published" && (
            <Link className="btn btn-ghost" to={`/programmes/${p.slug}`}>
              <Eye size={16} aria-hidden="true" />
              Voir la page publique
            </Link>
          )
        }
      >
        <div className="org-line sub">
          <Avatar initials={p.org.initials} org />
          {p.org.name} · <span className="tag">{p.kind_label}</span>{" "}
          <ProgramStatusChip value={p.status} />
        </div>
      </PageHeader>
      <div className="split">
        <div className="stack-l">
          <div className="card stack">
            <h2>Description</h2>
            <p className="small">{p.description}</p>
            <h3>Périmètre autorisé</h3>
            <ScopeList items={p.scope_in} />
            {p.scope_out.length > 0 && (
              <>
                <h3>Hors périmètre</h3>
                <ScopeList items={p.scope_out} out />
              </>
            )}
            {p.forbidden.length > 0 && (
              <>
                <h3>Méthodes interdites</h3>
                <Checklist items={p.forbidden} negative />
              </>
            )}
            <h3>Règles d’engagement</h3>
            {p.rules.length ? (
              <Checklist items={p.rules} />
            ) : (
              <p className="muted small">Aucune règle saisie.</p>
            )}
          </div>
        </div>
        <aside className="stack-l sticky-side" aria-label="Décision">
          {pending ? (
            <div className="card stack">
              <h2 className="h3">Contrôles avant publication</h2>
              <fieldset className="plain-fieldset stack-s">
                <legend className="sr-only">Contrôles obligatoires</legend>
                {CHECKS.map(([k, label]) => (
                  <label key={k} className="row small">
                    <input
                      type="checkbox"
                      checked={!!checks[k]}
                      onChange={(e) => setChecks((c) => ({ ...c, [k]: e.target.checked }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
              {p.has_authorization ? (
                <a className="btn btn-ghost btn-sm" href={adminApi.authorizationUrl(p.id)}>
                  <Download size={14} aria-hidden="true" />
                  Télécharger l’autorisation (PDF)
                </a>
              ) : (
                <p className="small tone-refused">Aucune autorisation jointe.</p>
              )}
              <Button
                variant="success"
                block
                disabled={!allChecked || !!busy}
                onClick={() => setConfirm(true)}
                aria-describedby={allChecked ? undefined : "publish-hint"}
              >
                Publier
              </Button>
              {!allChecked && (
                <span id="publish-hint" className="micro muted">
                  Cochez les trois contrôles pour publier.
                </span>
              )}
              <div className="divider" role="presentation">
                ou
              </div>
              <label className="field" htmlFor="review-note">
                <span className="lab">Correction attendue</span>
                <textarea
                  id="review-note"
                  className="input textarea-m"
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setNoteError("");
                  }}
                  aria-invalid={noteError ? "true" : undefined}
                  aria-describedby={noteError ? "review-note-err" : undefined}
                />
                {noteError && (
                  <span className="err" id="review-note-err" role="alert">
                    {noteError}
                  </span>
                )}
              </label>
              <Button
                variant="danger"
                block
                icon={Send}
                loading={busy === "changes"}
                disabled={!!busy}
                onClick={() => decide("changes")}
              >
                Demander une correction
              </Button>
            </div>
          ) : (
            <div className="card stack">
              <h2 className="h3">Décision</h2>
              <p className="small muted">Ce programme n’est pas en attente de validation.</p>
              {p.review_note && <Notice tone="warn">{p.review_note}</Notice>}
            </div>
          )}
        </aside>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Publier ce programme ?"
        confirmLabel="Publier"
        tone="success"
        busy={busy === "publish"}
        onConfirm={() => decide("publish")}
        onClose={() => setConfirm(false)}
      >
        <p>
          « {p.name} » deviendra visible par tous les étudiants, qui pourront soumettre des rapports
          sur {p.scope_in.join(", ")}.
        </p>
      </ConfirmDialog>
    </>
  );
}
