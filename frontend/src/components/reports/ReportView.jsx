import { useState } from "react";
import { AlertTriangle, CircleCheck, Download, FileDown, Paperclip, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { reportApi } from "../../services/endpoints";
import { isValidated, SEVERITY, STATUSES } from "../../utils/constants";
import { formatDate, formatSize, rewardLabel, timeAgo } from "../../utils/format";
import { Workflow } from "../ui/Bounty";
import Button from "../ui/Button";
import { Avatar } from "../ui/Chips";
import { Counter } from "../ui/Field";
import Notice from "../ui/Notice";
import { PageHeader } from "../ui/PageHeader";
import { tr } from "../../i18n";

/** Couleur d'un evenement, d'apres son texte : en francais, ou en anglais si le site est traduit. */
function eventTone(body) {
  if (/contestée|disputed/i.test(body)) return "ev-bad";
  if (/validée|corrigée|rouvert|versée|reçue|validated|fixed|reopened|as paid|received/i.test(body))
    return "ev-valid";
  if (/refusé|doublon|rejected|duplicate/i.test(body)) return "ev-bad";
  if (/analyse|in review/i.test(body)) return "ev-review";
  return "";
}

/**
 * Fil d'echanges : commentaires et evenements du workflow sur une meme ligne de temps.
 * Props : report ; onAdded(commentaire) appele apres l'envoi (mise a jour sans rechargement).
 */
export function CommentThread({ report, onAdded }) {
  const { user } = useAuth();
  const toast = useToast();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function post(e) {
    e.preventDefault();
    if (!body.trim()) {
      setError(tr("Le commentaire est vide."));
      return;
    }
    setSending(true);
    setError("");
    try {
      const c = await reportApi.comment(report.id, body.trim());
      onAdded(c);
      setBody("");
      toast.success(tr("Commentaire envoyé."));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="card" aria-labelledby="thread-title">
      <h2 id="thread-title" className="mb-4">
        {tr("Échanges")} <span className="print-only">{tr("et chronologie")}</span>
      </h2>
      <ol className="thread">
        {report.comments.map((c) =>
          c.is_system ? (
            <li key={c.id} className={`event ${eventTone(c.body)}`}>
              <span className="dot" aria-hidden="true">
                <span />
              </span>
              <span>
                <b>{c.author.name}</b> · {c.body}{" "}
                <time dateTime={c.created_at} title={formatDate(c.created_at)}>
                  · {timeAgo(c.created_at)}
                  <span className="print-only"> ({formatDate(c.created_at)})</span>
                </time>
              </span>
            </li>
          ) : (
            <li key={c.id} className="comment">
              <Avatar
                avatar={c.author.avatar}
                initials={c.author.initials}
                org={c.author.role === "organization"}
                system={c.author.role === "admin"}
              />
              <div className="grow">
                <div className="who">
                  {c.author.name}
                  {c.author.username === user?.username && (
                    <span className="muted"> {tr("(vous)")}</span>
                  )}{" "}
                  <time className="when" dateTime={c.created_at} title={formatDate(c.created_at)}>
                    · {timeAgo(c.created_at)}
                    <span className="print-only"> ({formatDate(c.created_at)})</span>
                  </time>
                </div>
                <p>{c.body}</p>
              </div>
            </li>
          ),
        )}
      </ol>
      <form onSubmit={post} className="mt-4 no-print">
        <label className="field" htmlFor="comment-body">
          <span className="lab">
            <span>{tr("Votre commentaire")}</span>
            <Counter value={body} max={4000} />
          </span>
          <textarea
            id="comment-body"
            className="input textarea-m"
            value={body}
            maxLength={4000}
            onChange={(e) => {
              setBody(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) post(e);
            }}
            placeholder={tr("Précision, question, preuve complémentaire…")}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error ? "comment-body-err" : "comment-body-hint"}
          />
          {error ? (
            <span className="err" id="comment-body-err" role="alert">
              {error}
            </span>
          ) : (
            <span className="hint" id="comment-body-hint">
              {tr("Ctrl + Entrée pour envoyer.")}
            </span>
          )}
        </label>
        <div className="row mt-3">
          <Button type="submit" variant="secondary" icon={Send} loading={sending}>
            {tr("Envoyer le commentaire")}
          </Button>
        </div>
      </form>
    </section>
  );
}

const SCOPE_TEXT = {
  in: ["ok", CircleCheck, tr("Vérification automatique : cible dans le périmètre du programme.")],
  out: ["bad", AlertTriangle, tr("Attention : la cible est désormais hors périmètre.")],
  unlisted: ["bad", AlertTriangle, tr("Attention : la cible ne figure plus dans le périmètre.")],
  invalid: ["bad", AlertTriangle, tr("Cible invalide.")],
};

/**
 * En-tete et fiche de synthese visibles uniquement a l'impression (export PDF) :
 * logo textuel Huntini, reference et toutes les metadonnees du rapport.
 */
function PrintSummary({ report }) {
  const severity = report.severity_final || report.severity_estimated;
  const rows = [
    [tr("Programme"), report.program.name],
    [tr("Auteur"), report.author],
    [tr("Envoyé le"), formatDate(report.created_at)],
    [tr("Cible testée"), report.target_url],
    [tr("Type de faille (OWASP)"), report.owasp_label],
    [tr("Gravité estimée"), SEVERITY[report.severity_estimated]?.label],
    [
      tr("Gravité retenue"),
      report.severity_final ? SEVERITY[report.severity_final]?.label : tr("Non qualifiée"),
    ],
    [tr("Statut"), STATUSES[report.status]],
    ["Points", isValidated(report.status) ? `+${report.points}` : "0"],
    ...(report.reward
      ? [[tr("Récompense"), `${rewardLabel(report.reward)} (${report.reward.status_label})`]]
      : []),
  ];
  return (
    <div className="print-only print-summary">
      <div className="print-brand">
        <strong>Huntini</strong> {tr("· Rapport de vulnérabilité")}{" "}
        <span className="mono">{report.ref}</span>
      </div>
      <p className="print-note">
        {tr(
          "Document confidentiel : ne pas divulguer avant la correction de la faille. Exporté le",
        )}{" "}
        {formatDate(new Date().toISOString())}
        {tr(". Gravité :")} {SEVERITY[severity]?.label}.
      </p>
      <dl className="print-meta">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Page de detail d'un rapport, commune aux trois roles.
 *
 * Props :
 * - report, setReport : donnees du rapport et mise a jour locale (commentaires, statut)
 * - crumbs : debut du fil d'Ariane (la reference du rapport est ajoutee)
 * - side : panneau lateral propre au role ; followNote : precision a cote du suivi
 */
export default function ReportView({ report, setReport, crumbs, side, followNote }) {
  const [tone, Icon, text] = SCOPE_TEXT[report.scope.verdict] || SCOPE_TEXT.invalid;
  return (
    <>
      <PrintSummary report={report} />
      <PageHeader
        title={report.title}
        crumbs={[...crumbs, { label: report.ref, mono: true }]}
        sub={tr(
          "{0} · par {1} · envoyé {2}",
          report.program.name,
          report.author,
          timeAgo(report.created_at),
        )}
        actions={
          <Button
            variant="secondary"
            icon={FileDown}
            onClick={() => window.print()}
            className="no-print"
            title={tr("Ouvre la boîte d’impression : choisissez « Enregistrer au format PDF »")}
          >
            {tr("Exporter en PDF")}
          </Button>
        }
      />
      <section className="card stack" aria-labelledby="follow-title">
        <div className="row between">
          <h2 id="follow-title" className="h3">
            {tr("Suivi")}
          </h2>
          {followNote && <span className="small muted">{followNote}</span>}
        </div>
        <Workflow key={report.status} status={report.status} />
      </section>
      <div className="split">
        <div className="stack-l">
          <section className="card stack" aria-labelledby="details-title">
            <h2 id="details-title">{tr("Détails du rapport")}</h2>
            <div className="grid g2">
              <div>
                <div className="muted small">{tr("Cible testée")}</div>
                <div className="mono small break-all">{report.target_url}</div>
              </div>
              <div>
                <div className="muted small">{tr("Type de faille (OWASP)")}</div>
                <div className="small">{report.owasp_label}</div>
              </div>
            </div>
            <Notice tone={tone} icon={Icon}>
              {text}
            </Notice>
            <div>
              <h3 className="mb-2">{tr("Étapes de reproduction")}</h3>
              <pre className="steps">{report.steps}</pre>
            </div>
            {report.impact && (
              <div>
                <h3 className="mb-2">Impact</h3>
                <p className="small">{report.impact}</p>
              </div>
            )}
            <div>
              <h3 className="mb-2">{tr("Preuve")}</h3>
              {report.attachment ? (
                <a className="scope-item attachment-link" href={report.attachment.url}>
                  <Paperclip size={16} aria-hidden="true" />
                  {report.attachment.name} · {formatSize(report.attachment.size)}
                  <Download size={16} aria-hidden="true" className="ml-auto no-print" />
                  <span className="sr-only">{tr("Télécharger")}</span>
                </a>
              ) : (
                <p className="muted small">{tr("Aucun fichier joint.")}</p>
              )}
            </div>
          </section>
          <CommentThread
            report={report}
            onAdded={(c) => setReport((r) => ({ ...r, comments: [...r.comments, c] }))}
          />
        </div>
        <aside className="stack-l sticky-side no-print" aria-label={tr("Actions et résumé")}>
          {side}
        </aside>
      </div>
    </>
  );
}
