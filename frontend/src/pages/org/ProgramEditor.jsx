import { useNavigate, useParams, Link } from "react-router-dom";
import { useState } from "react";
import { AlertTriangle, BarChart3, Eye } from "lucide-react";
import AirlockFields from "../../components/airlock/AirlockFields";
import AirlockLog from "../../components/airlock/AirlockLog";
import RewardFields from "../../components/rewards/RewardFields";
import { Checklist, PointsCompact } from "../../components/ui/Bounty";
import Button from "../../components/ui/Button";
import { ProgramStatusChip } from "../../components/ui/Chips";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { Counter, ErrorSummary, Field, FileDrop } from "../../components/ui/Field";
import Notice from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { orgApi } from "../../services/endpoints";
import { hasAirlock, isNamedKind, KINDS } from "../../utils/constants";
import { rewardErrors } from "../../utils/rewards";
import { tr } from "../../i18n";

const TARGET_RE = /^[\p{L}\p{N}_][\p{L}\p{N}_ .,:()+/'’-]{2,79}$/u;
const HOST_RE = /^(\*\.)?([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const lines = (t) =>
  t
    .split("\n")
    .map((l) => l.trim().toLowerCase().replace(/\s+/g, " "))
    .filter(Boolean);

const EMPTY = {
  name: "",
  kind: "web",
  description: "",
  scope_in: "",
  scope_out: "",
  forbidden: tr(
    "Déni de service et tests de charge\nIngénierie sociale\nScans automatisés massifs",
  ),
  rules: tr(
    "Utiliser uniquement des comptes de test.\nNe pas accéder aux données de tiers.\nNe pas divulguer la faille avant sa correction.",
  ),
  access_notes: "",
  remove_asset: false,
  reward_type: "none",
  reward_details: "",
  reward_critical: 0,
  reward_high: 0,
  reward_medium: 0,
  reward_low: 0,
};

/** Valeurs du formulaire a partir d'un programme renvoye par l'API. */
function toForm(p) {
  return {
    name: p.name,
    kind: p.kind,
    description: p.description,
    scope_in: p.scope_in.join("\n"),
    scope_out: p.scope_out.join("\n"),
    forbidden: p.forbidden.join("\n"),
    rules: p.rules.join("\n"),
    access_notes: p.access_notes,
    remove_asset: false,
    reward_type: p.reward.type,
    reward_details: p.reward.details,
    ...Object.fromEntries(Object.entries(p.reward.amounts).map(([k, n]) => [`reward_${k}`, n])),
  };
}

/** Formulaire de creation / modification ; `program` est null pour un nouveau programme. */
function EditorForm({ program }) {
  const editing = Boolean(program);
  const navigate = useNavigate();
  const toast = useToast();
  const f = useForm(editing ? toForm(program) : EMPTY);
  const [file, setFile] = useState(null);
  const [asset, setAsset] = useState(null);
  const [mode, setMode] = useState(null); // "draft" | "submit"

  const canSubmit = !program || ["draft", "changes_requested"].includes(program.status);
  const named = isNamedKind(f.values.kind);
  const airlock = hasAirlock(f.values.kind);
  const badLine = (field) =>
    lines(f.values[field]).find((l) => !(named ? TARGET_RE : HOST_RE).test(l));
  const badTarget = (field) =>
    badLine(field) &&
    (named
      ? tr("Nom de cible invalide : {0}. De 3 à 80 caractères.", badLine(field))
      : tr("Domaine invalide : {0}.", badLine(field)));

  function save(submit) {
    setMode(submit ? "submit" : "draft");
    return f.submit(
      (v) => ({
        name: v.name.trim().length < 3 && tr("Donnez un nom au programme."),
        description:
          v.description.trim().length < 20 && tr("Décrivez l’application (20 caractères minimum)."),
        scope_in: !lines(v.scope_in).length
          ? tr("Indiquez au moins une cible testable.")
          : badTarget("scope_in"),
        scope_out: badTarget("scope_out"),
        asset:
          submit &&
          named &&
          !asset &&
          !(program?.asset_name && !v.remove_asset) &&
          !v.access_notes.trim() &&
          tr("Déposez un fichier ou décrivez un accès de test."),
        authorization:
          submit &&
          !file &&
          !program?.has_authorization &&
          tr("L’autorisation signée est exigée avant l’envoi pour validation."),
        ...rewardErrors(v),
      }),
      async (v) => {
        const data = new FormData();
        Object.entries(v).forEach(([k, val]) =>
          data.append(k, k.startsWith("reward_") && val === "" && k !== "reward_details" ? 0 : val),
        );
        if (file) data.append("authorization", file);
        if (asset && airlock) data.append("asset", asset);
        if (submit) data.append("submit", "true");
        const saved = editing
          ? await orgApi.updateProgram(program.id, data)
          : await orgApi.createProgram(data);
        const sent = saved.status === "pending" && program?.status !== "pending";
        toast.success(sent ? tr("Programme envoyé pour validation.") : tr("Programme enregistré."));
        navigate("/organisation/programmes");
      },
    )();
  }

  const nIn = lines(f.values.scope_in).length;
  return (
    <div className="split">
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          save(canSubmit);
        }}
        noValidate
      >
        <h2 className="sr-only">{tr("Description du programme")}</h2>
        <ErrorSummary message={f.formError} />
        <div className="grid g2">
          <Field id="f-name" label={tr("Nom du programme")} error={f.errors.name}>
            <input
              className="input"
              maxLength={120}
              placeholder={tr("Ex. : Portail du club")}
              {...f.bind("name")}
            />
          </Field>
          <Field id="f-kind" label={tr("Type de cible")}>
            <select className="input" {...f.bind("kind")}>
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          id="f-description"
          label="Description"
          error={f.errors.description}
          counter={<Counter value={f.values.description} max={2000} />}
        >
          <textarea
            className="input"
            maxLength={2000}
            placeholder={tr("Ce que fait l’application, à qui elle sert")}
            {...f.bind("description")}
          />
        </Field>
        <Field
          id="f-scope_in"
          label={tr("Périmètre autorisé")}
          error={f.errors.scope_in}
          hint={
            named
              ? tr("Une cible par ligne : nom et version. L’étudiant la choisit dans cette liste.")
              : tr(
                  "Un domaine par ligne ({0} saisi{1}). *.domaine.example couvre les sous-domaines. Sert à la vérification automatique des rapports.",
                  nIn,
                  nIn > 1 ? "s" : "",
                )
          }
        >
          <textarea
            className="input code"
            spellCheck={false}
            placeholder={
              named
                ? tr("firmware serrure 2.1\nagent de réservation")
                : "app.exemple.example\napi.exemple.example"
            }
            {...f.bind("scope_in")}
          />
        </Field>
        <Field id="f-scope_out" label={tr("Exclusions")} optional error={f.errors.scope_out}>
          <textarea
            className="input code textarea-s"
            spellCheck={false}
            placeholder={named ? tr("serveur de production") : "admin.exemple.example"}
            {...f.bind("scope_out")}
          />
        </Field>
        <Field
          id="f-forbidden"
          label={tr("Méthodes interdites")}
          optional
          hint={tr("Une règle par ligne.")}
        >
          <textarea className="input" {...f.bind("forbidden")} />
        </Field>
        <Field id="f-rules" label={tr("Règles d’engagement")} hint={tr("Une règle par ligne.")}>
          <textarea className="input" {...f.bind("rules")} />
        </Field>
        {airlock && <AirlockFields f={f} program={program} file={asset} onFile={setAsset} />}
        <RewardFields f={f} />
        <Field
          id="f-authorization"
          as="div"
          label={tr("Autorisation signée")}
          error={f.errors.authorization}
          hint={
            program?.has_authorization
              ? tr("Un document est déjà enregistré ; déposez-en un autre pour le remplacer.")
              : tr("Exigé par l’équipe Huntini avant toute publication.")
          }
        >
          <FileDrop
            id="f-authorization"
            accept=".pdf"
            file={file}
            onChange={setFile}
            invalid={!!f.errors.authorization}
            prompt={tr("Document autorisant les tests")}
          />
        </Field>
        <div className="row">
          {canSubmit ? (
            <>
              <Button
                type="submit"
                loading={f.submitting && mode === "submit"}
                disabled={f.submitting}
              >
                {tr("Envoyer pour validation")}
              </Button>
              <Button
                variant="ghost"
                loading={f.submitting && mode === "draft"}
                disabled={f.submitting}
                onClick={() => save(false)}
              >
                {tr("Enregistrer le brouillon")}
              </Button>
            </>
          ) : (
            <Button type="submit" loading={f.submitting}>
              {tr("Enregistrer les modifications")}
            </Button>
          )}
        </div>
      </form>
      <aside className="card stack sticky-side" aria-label={tr("Avant publication")}>
        <h2 className="h3">{tr("Avant publication")}</h2>
        <Checklist
          items={[
            tr("L’équipe Huntini vérifie le périmètre et l’autorisation."),
            tr("Le programme est visible après validation."),
            tr(
              "Modifier ensuite la cible, les règles ou l’autorisation demande une nouvelle validation.",
            ),
          ]}
        />
        <h2 className="h3">{tr("Barème appliqué")}</h2>
        <PointsCompact />
        {(program?.asset_name || program?.access_notes) && <AirlockLog programId={program.id} />}
      </aside>
    </div>
  );
}

export default function ProgramEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? tr("Modifier le programme") : tr("Nouveau programme"));
  const {
    data: program,
    loading,
    error,
    reload,
  } = useAsync(() => (editing ? orgApi.program(id) : Promise.resolve(null)), [id]);

  if (editing && loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;

  const published = program?.status === "published";
  return (
    <>
      <PageHeader
        title={editing ? program.name : tr("Nouveau programme")}
        crumbs={[
          { to: "/organisation/programmes", label: tr("Mes programmes") },
          { label: editing ? program.name : tr("Nouveau") },
        ]}
        actions={
          editing && (
            <>
              <ProgramStatusChip value={program.status} />
              {published && (
                <>
                  <Link
                    className="btn btn-ghost"
                    to={`/organisation/programmes/${program.id}/stats`}
                  >
                    <BarChart3 size={16} aria-hidden="true" />
                    {tr("Statistiques")}
                  </Link>
                  <Link className="btn btn-ghost" to={`/programmes/${program.slug}`}>
                    <Eye size={16} aria-hidden="true" />
                    {tr("Voir la page publique")}
                  </Link>
                </>
              )}
            </>
          )
        }
      />

      {program?.status === "changes_requested" && program.review_note && (
        <Notice tone="warn" icon={AlertTriangle}>
          <strong>{tr("Correction demandée par l’équipe Huntini :")}</strong> {program.review_note}
        </Notice>
      )}
      {program?.status === "pending" && (
        <Notice tone="teal">
          {tr(
            "Ce programme est en cours de validation. Vous pouvez encore corriger le formulaire.",
          )}
        </Notice>
      )}

      {published && (
        <Notice tone="teal">
          {tr(
            "Modifier la cible, le périmètre, les règles, l’accès de test ou l’autorisation renvoie le programme en validation : il est masqué jusqu’à l’accord de l’équipe Huntini.",
          )}
        </Notice>
      )}

      {/* La cle reinitialise le formulaire si l'on passe d'un programme a l'autre. */}
      <EditorForm key={program?.id ?? "nouveau"} program={program} />
    </>
  );
}
