import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MailCheck, XCircle } from "lucide-react";
import Button from "../../components/ui/Button";
import { PageLoader } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { authApi } from "../../services/endpoints";
import { ROLE_HOME } from "../../utils/constants";

const ICON = { ok: CheckCircle2, error: XCircle, waiting: MailCheck };

export default function Verify() {
  useDocumentTitle("Vérification de l’email");
  const [params] = useSearchParams();
  const token = params.get("token");
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [state, setState] = useState(token ? "checking" : "waiting");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [devLink, setDevLink] = useState("");
  const done = useRef(false);

  useEffect(() => {
    if (!token || done.current) return;
    done.current = true;
    authApi
      .verify(token)
      .then(() => {
        setState("ok");
        refresh().catch(() => {});
      })
      .catch((e) => {
        setState("error");
        setError(e.message);
      });
  }, [token, refresh]);

  async function resend() {
    setSending(true);
    try {
      const r = await authApi.resendVerification();
      toast.success(r.detail);
      if (r.dev_link) setDevLink(r.dev_link);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  }

  if (state === "checking") return <PageLoader />;

  const Icon = ICON[state];
  const home = user ? ROLE_HOME[user.role] : "/connexion";
  return (
    <main className="auth">
      <div className="card stack text-center">
        <div className={state === "error" ? "tone-refused" : "tone-teal"}>
          <Icon size={40} aria-hidden="true" />
        </div>
        {state === "ok" && (
          <>
            <h1>Adresse vérifiée</h1>
            <p className="muted small">
              Votre compte est actif : vous pouvez soumettre des rapports.
            </p>
            <Link className="btn btn-primary btn-block" to={home}>
              {user ? "Aller à mon espace" : "Se connecter"}
            </Link>
          </>
        )}
        {state === "error" && (
          <>
            <h1>Lien invalide</h1>
            <p className="muted small" role="alert">
              {error}
            </p>
            {user && (
              <Button block onClick={resend} loading={sending}>
                Recevoir un nouveau lien
              </Button>
            )}
          </>
        )}
        {state === "waiting" && (
          <>
            <h1>{user?.email_verified ? "Adresse déjà vérifiée" : "Vérifiez votre email"}</h1>
            <p className="muted small">
              {user?.email_verified ? (
                "Rien à faire de plus."
              ) : (
                <>
                  Un lien de confirmation a été envoyé
                  {user ? (
                    <>
                      {" "}
                      à <strong>{user.email}</strong>
                    </>
                  ) : (
                    ""
                  )}
                  . La participation aux programmes s’ouvre une fois l’adresse universitaire
                  vérifiée.
                </>
              )}
            </p>
            {user && !user.email_verified && (
              <Button variant="secondary" block onClick={resend} loading={sending}>
                Renvoyer le lien
              </Button>
            )}
            {devLink && (
              <Notice tone="teal" className="text-left">
                Mode développement : <a href={devLink}>ouvrir le lien de vérification</a> (il
                s’affiche aussi dans la console de Django).
              </Notice>
            )}
            <Link className="btn btn-ghost btn-block" to={home}>
              {user ? "Continuer vers mon espace" : "Retour à la connexion"}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
