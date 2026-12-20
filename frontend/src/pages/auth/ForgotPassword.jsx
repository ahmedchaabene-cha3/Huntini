import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MailCheck } from "lucide-react";
import Button from "../../components/ui/Button";
import { ErrorSummary, Field, PasswordInput } from "../../components/ui/Field";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { authApi } from "../../services/endpoints";
import { tr } from "../../i18n";

function RequestForm() {
  const [sent, setSent] = useState(false);
  const f = useForm({ email: "" });
  const onSubmit = f.submit(
    (v) => ({
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) && tr("Adresse email invalide."),
    }),
    async (v) => {
      await authApi.requestReset(v.email);
      setSent(true);
    },
  );
  if (sent) {
    return (
      <div className="card stack text-center" role="status">
        <div className="tone-teal">
          <MailCheck size={40} aria-hidden="true" />
        </div>
        <h1>{tr("Consultez vos emails")}</h1>
        <p className="muted small">
          {tr("Si un compte existe pour")} <strong>{f.values.email}</strong>
          {tr(
            ", un lien de réinitialisation vient d’être envoyé. En développement, il s’affiche dans la console de Django.",
          )}
        </p>
        <Link className="btn btn-secondary btn-block" to="/connexion">
          {tr("Retour à la connexion")}
        </Link>
      </div>
    );
  }
  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <h1>{tr("Mot de passe oublié")}</h1>
      <p className="muted small">
        {tr(
          "Indiquez l’adresse de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.",
        )}
      </p>
      <ErrorSummary message={f.formError} />
      <Field id="f-email" label="Email" error={f.errors.email}>
        <input className="input" type="email" autoComplete="email" {...f.bind("email")} />
      </Field>
      <Button type="submit" block loading={f.submitting}>
        {tr("Envoyer le lien")}
      </Button>
      <Link className="small center" to="/connexion">
        {tr("Retour à la connexion")}
      </Link>
    </form>
  );
}

function ResetForm({ uid, token }) {
  const navigate = useNavigate();
  const toast = useToast();
  const f = useForm({ new_password: "", confirm: "" });
  const onSubmit = f.submit(
    (v) => ({
      new_password: v.new_password.length < 12 && tr("12 caractères minimum."),
      confirm: v.confirm !== v.new_password && tr("Les deux mots de passe diffèrent."),
    }),
    async (v) => {
      const r = await authApi.confirmReset({ uid, token, new_password: v.new_password });
      toast.success(r.detail);
      navigate("/connexion", { replace: true });
    },
  );
  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <h1>{tr("Nouveau mot de passe")}</h1>
      <ErrorSummary message={f.formError} />
      <Field
        id="f-new_password"
        label={tr("Nouveau mot de passe")}
        error={f.errors.new_password}
        hint={tr("12 caractères minimum.")}
      >
        <PasswordInput autoComplete="new-password" showStrength {...f.bind("new_password")} />
      </Field>
      <Field id="f-confirm" label="Confirmation" error={f.errors.confirm}>
        <PasswordInput autoComplete="new-password" {...f.bind("confirm")} />
      </Field>
      <Button type="submit" block loading={f.submitting}>
        {tr("Enregistrer")}
      </Button>
    </form>
  );
}

export default function ForgotPassword() {
  useDocumentTitle(tr("Mot de passe oublié"));
  const [params] = useSearchParams();
  const uid = params.get("uid");
  const token = params.get("token");
  return (
    <main className="auth">
      {uid && token ? <ResetForm uid={uid} token={token} /> : <RequestForm />}
    </main>
  );
}
