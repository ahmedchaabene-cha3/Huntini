import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { publicApi, studentApi } from "../../services/endpoints";
import { formatDate, formatSize } from "../../utils/format";
import Button from "../ui/Button";
import { ErrorState, Spinner } from "../ui/Feedback";
import Notice from "../ui/Notice";
import { tr } from "../../i18n";

/** Contenu remis a l'etudiant : fichier, empreinte et notes d'acces. */
export function AirlockContent({ slug, file, notes }) {
  return (
    <>
      {file && (
        <div className="stack-s">
          <a className="btn btn-primary" href={publicApi.assetUrl(slug)}>
            <Download size={16} aria-hidden="true" />
            {tr("Télécharger")} {file.name}
          </a>
          <p className="micro muted">
            {formatSize(file.size)} · SHA-256 <span className="mono wrap-any">{file.sha256}</span>
          </p>
        </div>
      )}
      {notes && (
        <div>
          <h3>{tr("Accès de test")}</h3>
          <p className="small pre-line">{notes}</p>
        </div>
      )}
    </>
  );
}

function StudentAirlock({ slug }) {
  const { data, loading, error, reload, setData } = useAsync(() => studentApi.access(slug), [slug]);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h3" />;
  if (data.revoked)
    return <Notice tone="warn">{tr("L’organisation a retiré votre accès.")}</Notice>;
  if (data.granted)
    return (
      <>
        <AirlockContent slug={slug} file={data.file} notes={data.notes} />
        <p className="micro muted">
          {tr("Engagement accepté le {0}.", formatDate(data.accepted_at))}
        </p>
      </>
    );

  async function open() {
    setBusy(true);
    setFailure("");
    try {
      setData(await studentApi.acceptAccess(slug));
    } catch (e) {
      setFailure(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <label className="row small airlock-accept">
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        <span>
          {tr(
            "Je garde ce contenu confidentiel, je l’utilise seulement pour ce programme et je le supprime après mes tests.",
          )}
        </span>
      </label>
      {failure && (
        <Notice tone="bad" role="alert">
          {failure}
        </Notice>
      )}
      <div>
        <Button icon={ShieldCheck} disabled={!accepted} loading={busy} onClick={open}>
          {tr("Ouvrir le sas")}
        </Button>
      </div>
    </>
  );
}

/** Sas d'un programme : absent si l'organisation n'y a rien depose. */
export default function AirlockCard({ program }) {
  const { user } = useAuth();
  const { file_size: size, has_notes: hasNotes } = program.access ?? {};
  if (size == null && !hasNotes) return null;
  const content = [
    size != null && tr("un fichier à tester ({0})", formatSize(size)),
    hasNotes && tr("un accès de test"),
  ].filter(Boolean);
  return (
    <div className="card stack">
      <h2>{tr("Sas sécurisé")}</h2>
      <p className="muted small">
        {tr("Contient :")} {content.join(", ")}.{" "}
        {tr(
          "Vous le récupérez sur Huntini, sans jamais vous connecter au réseau de l’organisation. Chaque retrait est enregistré.",
        )}
      </p>
      {user?.role === "student" && user.email_verified ? (
        <StudentAirlock slug={program.slug} />
      ) : (
        <p className="small">
          {tr("Réservé aux étudiants dont l’adresse universitaire est vérifiée.")}{" "}
          {!user && (
            <Link to="/connexion" state={{ from: { pathname: `/programmes/${program.slug}` } }}>
              {tr("Se connecter")}
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
