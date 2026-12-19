import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, CircleCheck, Info, MailWarning } from "lucide-react";
import { PointsCompact, ScopeList } from "../../components/ui/Bounty";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { Counter, ErrorSummary, Field, FileDrop } from "../../components/ui/Field";
import Notice from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { publicApi, studentApi } from "../../services/endpoints";
import { OWASP, SEVERITIES } from "../../utils/constants";
import { checkScope, scopeMessage, VERDICT } from "../../utils/scope";

const ICON = { ok: CircleCheck, bad: AlertTriangle, info: Info };
const DRAFT_KEY = (slug) => `huntini.draft.${slug}`;

function loadDraft(slug) {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY(slug))) || null;
  } catch {
    return null;
  }
}

export default function SubmitReport() {
  const { slug } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const program = useAsync(() => publicApi.program(slug), [slug]);
  useDocumentTitle("Soumettre un rapport");

  const draft = useMemo(() => {
    const d = loadDraft(slug);
    return d && (d.title || d.steps || d.target_url) ? d : null;
  }, [slug]);
  const f = useForm(
    draft || {
      title: "",
      target_url: "",
      owasp: "A01",
      severity_estimated: "medium",
      steps: "",
      impact: "",
      accept_rules: false,
    },
  );
  const [file, setFile] = useState(null);
  const submitted = useRef(false);

  // UX : brouillon conserve localement (hors fichier) pour ne rien perdre en cas de fermeture.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY(slug), JSON.stringify({ ...f.values, accept_rules: false }));
      } catch {
        /* stockage indisponible */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [f.values, slug]);

  // UX : confirmation avant de quitter un formulaire commence.
  const dirty = Boolean(f.values.title || f.values.steps || file);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !submitted.current && currentLocation.pathname !== nextLocation.pathname,
  );

  if (program.loading) return <SkeletonDetail />;
  if (program.error)
    return <ErrorState error={program.error} onRetry={program.reload} titleAs="h1" />;
  const p = program.data;
  const scope = checkScope(f.values.target_url, p.scope_in, p.scope_out);
  const msg = scopeMessage(scope);

  const onSubmit = f.submit(
    (v) => ({
      title: v.title.trim().length < 8 && "Résumez la faille en une phrase (8 caractères minimum).",
      target_url:
        scope.verdict !== VERDICT.IN &&
        (scope.verdict === VERDICT.EMPTY ? "Indiquez l’URL testée." : msg.text),
      steps:
        v.steps.trim().length < 30 &&
        "Détaillez les étapes de reproduction (30 caractères minimum).",
      accept_rules: !v.accept_rules && "Confirmez avoir respecté le périmètre et les règles.",
    }),
    async (v) => {
      const data = new FormData();
      Object.entries(v).forEach(([k, val]) =>
        data.append(k, typeof val === "boolean" ? String(val) : val),
      );
      if (file) data.append("attachment", file);
      const report = await studentApi.submitReport(slug, data);
      submitted.current = true;
      try {
        localStorage.removeItem(DRAFT_KEY(slug));
      } catch {
        /* rien */
      }
      toast.success(`Rapport ${report.ref} envoyé à ${p.org.name}.`);
      navigate(`/etudiant/rapports/${report.id}`);
    },
  );

  return (
    <>
      <PageHeader
        title="Soumettre un rapport"
        crumbs={[
          { to: "/programmes", label: "Programmes" },
          { to: `/programmes/${slug}`, label: p.name },
          { label: "Nouveau rapport" },
        ]}
        actions={draft && <span className="tag">Brouillon restauré</span>}
      />

      {!user.email_verified && (
        <Notice tone="warn" icon={MailWarning}>
          Votre adresse universitaire n’est pas encore vérifiée : l’envoi sera refusé.{" "}
          <Link to="/inscription/verification">Renvoyer le lien</Link>
        </Notice>
      )}

      <div className="split">
        <form className="card stack" onSubmit={onSubmit} noValidate>
          <h2 className="sr-only">Formulaire du rapport</h2>
          <ErrorSummary message={f.formError} />
          <Field
            id="f-title"
            label="Titre"
            error={f.errors.title}
            counter={<Counter value={f.values.title} max={160} />}
          >
            <input
              className="input"
              maxLength={160}
              placeholder="Résumez la faille en une phrase"
              {...f.bind("title")}
            />
          </Field>
          <Field id="f-target_url" label="URL testée" error={f.errors.target_url}>
            <input
              className="input code"
              placeholder={`${p.scope_in[0]}/page`}
              autoComplete="off"
              spellCheck={false}
              {...f.bind("target_url")}
            />
          </Field>
          <Notice tone={msg.tone} icon={ICON[msg.tone]} role="status" aria-live="polite">
            {msg.text}
          </Notice>
          <div className="grid g2">
            <Field id="f-owasp" label="Type de faille (OWASP)">
              <select className="input" {...f.bind("owasp")}>
                {OWASP.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id="f-severity_estimated"
              label="Gravité estimée"
              hint="L’organisation fixe la gravité retenue."
            >
              <select className="input" {...f.bind("severity_estimated")}>
                {SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label} ({s.points} pts)
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            id="f-steps"
            label="Étapes de reproduction"
            error={f.errors.steps}
            counter={<Counter value={f.values.steps} max={8000} />}
          >
            <textarea
              className="input code textarea-l"
              maxLength={8000}
              placeholder={"1. Ouvrir…\n2. Envoyer…\n3. Observer…"}
              {...f.bind("steps")}
            />
          </Field>
          <Field id="f-impact" label="Impact" optional>
            <textarea
              className="input textarea-s"
              maxLength={2000}
              placeholder="Ce qu’un attaquant pourrait faire avec cette faille"
              {...f.bind("impact")}
            />
          </Field>
          <Field id="f-attachment" as="div" label="Preuve" optional error={f.errors.attachment}>
            <FileDrop
              id="f-attachment"
              file={file}
              onChange={setFile}
              invalid={!!f.errors.attachment}
              prompt="Déposer une capture ou un fichier"
            />
          </Field>
          <div className="field">
            <label className="row small">
              <input
                type="checkbox"
                id="f-accept_rules"
                checked={f.values.accept_rules}
                onChange={(e) => f.set("accept_rules", e.target.checked)}
                aria-invalid={f.errors.accept_rules ? "true" : undefined}
                aria-describedby={f.errors.accept_rules ? "f-accept_rules-err" : undefined}
              />
              <span>J’ai respecté le périmètre et les règles d’engagement.</span>
            </label>
            {f.errors.accept_rules && (
              <span className="err" id="f-accept_rules-err" role="alert">
                {f.errors.accept_rules}
              </span>
            )}
          </div>
          <div className="row">
            <Button type="submit" loading={f.submitting} disabled={scope.verdict === VERDICT.OUT}>
              Envoyer le rapport
            </Button>
            <Link className="btn btn-ghost" to={`/programmes/${slug}`}>
              Annuler
            </Link>
          </div>
        </form>
        <aside className="stack-l sticky-side" aria-label="Périmètre et barème">
          <div className="card stack">
            <h2 className="h3">Périmètre autorisé</h2>
            <ScopeList items={p.scope_in} hostHit={scope.host} />
          </div>
          {p.scope_out.length > 0 && (
            <div className="card stack">
              <h2 className="h3">Hors périmètre</h2>
              <ScopeList items={p.scope_out} out />
            </div>
          )}
          <div className="card stack">
            <h2 className="h3">Barème</h2>
            <PointsCompact highlight={f.values.severity_estimated} />
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title="Quitter sans envoyer ?"
        confirmLabel="Quitter"
        tone="danger"
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      >
        <p>
          Votre brouillon (sans la pièce jointe) est conservé sur cet appareil : vous pourrez le
          reprendre plus tard.
        </p>
      </ConfirmDialog>
    </>
  );
}
