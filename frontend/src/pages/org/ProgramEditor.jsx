import { useNavigate, useParams, Link } from "react-router-dom";
import { useState } from "react";
import { AlertTriangle, BarChart3, Eye } from "lucide-react";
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
import { KINDS } from "../../utils/constants";

const HOST_RE = /^(\*\.)?([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const lines = (t) =>
  t
    .split("\n")
    .map((l) => l.trim().toLowerCase())
    .filter(Boolean);

const EMPTY = {
  name: "",
  kind: "web",
  description: "",
  scope_in: "",
  scope_out: "",
  forbidden: "Déni de service et tests de charge\nIngénierie sociale\nScans automatisés massifs",
  rules:
    "Utiliser uniquement des comptes de test.\nNe pas accéder aux données de tiers.\nNe pas divulguer la faille avant sa correction.",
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
  };
}

/** Formulaire de creation / modification ; `program` est null pour un nouveau programme. */
function EditorForm({ program }) {
  const editing = Boolean(program);
  const navigate = useNavigate();
  const toast = useToast();
  const f = useForm(editing ? toForm(program) : EMPTY);
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState(null); // "draft" | "submit"

  const canSubmit = !program || ["draft", "changes_requested"].includes(program.status);
  const badLine = (field) => lines(f.values[field]).find((l) => !HOST_RE.test(l));

  function save(submit) {
    setMode(submit ? "submit" : "draft");
    return f.submit(
      (v) => ({
        name: v.name.trim().length < 3 && "Donnez un nom au programme.",
        description:
          v.description.trim().length < 20 && "Décrivez l’application (20 caractères minimum).",
        scope_in: !lines(v.scope_in).length
          ? "Indiquez au moins un domaine testable."
          : badLine("scope_in") && `Domaine invalide : ${badLine("scope_in")}.`,
        scope_out: badLine("scope_out") && `Domaine invalide : ${badLine("scope_out")}.`,
        authorization:
          submit &&
          !file &&
          !program?.has_authorization &&
          "L’autorisation signée est exigée avant l’envoi pour validation.",
      }),
      async (v) => {
        const data = new FormData();
        Object.entries(v).forEach(([k, val]) => data.append(k, val));
        if (file) data.append("authorization", file);
        if (submit) data.append("submit", "true");
        if (editing) await orgApi.updateProgram(program.id, data);
        else await orgApi.createProgram(data);
        toast.success(
          submit && canSubmit ? "Programme envoyé pour validation." : "Programme enregistré.",
        );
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
        <h2 className="sr-only">Description du programme</h2>
        <ErrorSummary message={f.formError} />
        <div className="grid g2">
          <Field id="f-name" label="Nom du programme" error={f.errors.name}>
            <input
              className="input"
              maxLength={120}
              placeholder="Ex. : Portail du club"
              {...f.bind("name")}
            />
          </Field>
          <Field id="f-kind" label="Type de cible">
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
            placeholder="Ce que fait l’application, à qui elle sert"
            {...f.bind("description")}
          />
        </Field>
        <Field
          id="f-scope_in"
          label="Périmètre autorisé"
          error={f.errors.scope_in}
          hint={`Un domaine par ligne (${nIn} saisi${nIn > 1 ? "s" : ""}). *.domaine.example couvre les sous-domaines. Sert à la vérification automatique des rapports.`}
        >
          <textarea
            className="input code"
            spellCheck={false}
            placeholder={"app.exemple.example\napi.exemple.example"}
            {...f.bind("scope_in")}
          />
        </Field>
        <Field id="f-scope_out" label="Exclusions" optional error={f.errors.scope_out}>
          <textarea
            className="input code textarea-s"
            spellCheck={false}
            placeholder="admin.exemple.example"
            {...f.bind("scope_out")}
          />
        </Field>
        <Field id="f-forbidden" label="Méthodes interdites" optional hint="Une règle par ligne.">
          <textarea className="input" {...f.bind("forbidden")} />
        </Field>
        <Field id="f-rules" label="Règles d’engagement" hint="Une règle par ligne.">
          <textarea className="input" {...f.bind("rules")} />
        </Field>
        <Field
          id="f-authorization"
          as="div"
          label="Autorisation signée"
          error={f.errors.authorization}
          hint={
            program?.has_authorization
              ? "Un document est déjà enregistré ; déposez-en un autre pour le remplacer."
              : "Exigé par l’équipe Huntini avant toute publication."
          }
        >
          <FileDrop
            id="f-authorization"
            accept=".pdf"
            file={file}
            onChange={setFile}
            invalid={!!f.errors.authorization}
            prompt="Document autorisant les tests"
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
                Envoyer pour validation
              </Button>
              <Button
                variant="ghost"
                loading={f.submitting && mode === "draft"}
                disabled={f.submitting}
                onClick={() => save(false)}
              >
                Enregistrer le brouillon
              </Button>
            </>
          ) : (
            <Button type="submit" loading={f.submitting}>
              Enregistrer les modifications
            </Button>
          )}
        </div>
      </form>
      <aside className="card stack sticky-side" aria-label="Avant publication">
        <h2 className="h3">Avant publication</h2>
        <Checklist
          items={[
            "L’équipe Huntini vérifie le périmètre et l’autorisation.",
            "Le programme est visible après validation.",
            "Vous pouvez modifier le périmètre à tout moment.",
          ]}
        />
        <h2 className="h3">Barème appliqué</h2>
        <PointsCompact />
      </aside>
    </div>
  );
}

export default function ProgramEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? "Modifier le programme" : "Nouveau programme");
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
        title={editing ? program.name : "Nouveau programme"}
        crumbs={[
          { to: "/organisation/programmes", label: "Mes programmes" },
          { label: editing ? program.name : "Nouveau" },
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
                    Statistiques
                  </Link>
                  <Link className="btn btn-ghost" to={`/programmes/${program.slug}`}>
                    <Eye size={16} aria-hidden="true" />
                    Voir la page publique
                  </Link>
                </>
              )}
            </>
          )
        }
      />

      {program?.status === "changes_requested" && program.review_note && (
        <Notice tone="warn" icon={AlertTriangle}>
          <strong>Correction demandée par l’équipe Huntini :</strong> {program.review_note}
        </Notice>
      )}
      {program?.status === "pending" && (
        <Notice tone="teal">
          Ce programme est en cours de validation. Vous pouvez encore corriger le formulaire.
        </Notice>
      )}

      {/* La cle reinitialise le formulaire si l'on passe d'un programme a l'autre. */}
      <EditorForm key={program?.id ?? "nouveau"} program={program} />
    </>
  );
}
