import { Link, useLocation, useNavigate } from "react-router-dom";
import { Building2, GraduationCap, ShieldCheck } from "lucide-react";
import Button from "../../components/ui/Button";
import { ErrorSummary, Field, PasswordInput } from "../../components/ui/Field";
import Logo from "../../components/ui/Logo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ROLE_HOME } from "../../utils/constants";
import { tr } from "../../i18n";

const ICONS = { student: GraduationCap, organization: Building2, admin: ShieldCheck };

export default function Login() {
  useDocumentTitle(
    tr("Connexion"),
    tr("Connectez-vous à votre espace Huntini (étudiant, organisation ou administration)."),
  );
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const f = useForm({ email: "", password: "" });

  async function doLogin(email, password) {
    const user = await login(email, password);
    toast.success(tr("Bienvenue, {0}.", user.public_name));
    const from = location.state?.from?.pathname;
    navigate(from && from !== "/connexion" ? from : ROLE_HOME[user.role], { replace: true });
  }

  const onSubmit = f.submit(
    (v) => ({
      email: !v.email.trim() && tr("Indiquez votre email."),
      password: !v.password && tr("Indiquez votre mot de passe."),
    }),
    (v) => doLogin(v.email, v.password),
  );

  function loginAsDemo(email) {
    f.setValues({ email, password: DEMO_PASSWORD });
    f.submit(null, () => doLogin(email, DEMO_PASSWORD))();
  }

  return (
    <main className="auth">
      <form className="card stack" onSubmit={onSubmit} noValidate>
        <div className="auth-head">
          <Logo />
          <h1>{tr("Connexion")}</h1>
          <p className="muted small mt-1">{tr("Accédez à votre espace.")}</p>
        </div>
        <ErrorSummary message={f.formError} />
        <Field id="f-email" label="Email" error={f.errors.email}>
          <input
            className="input"
            type="email"
            autoComplete="email"
            placeholder="prenom.nom@universite.example"
            {...f.bind("email")}
          />
        </Field>
        <Field id="f-password" label={tr("Mot de passe")} error={f.errors.password}>
          <PasswordInput autoComplete="current-password" {...f.bind("password")} />
        </Field>
        <Link className="small" to="/mot-de-passe-oublie">
          {tr("Mot de passe oublié ?")}
        </Link>
        <Button type="submit" block loading={f.submitting}>
          {tr("Se connecter")}
        </Button>
        <p className="muted small center">
          {tr("Pas encore de compte ?")} <Link to="/inscription">{tr("Créer un compte")}</Link>
        </p>
        <div className="divider" role="presentation">
          {tr("Démonstration")}
        </div>
        <div className="demo-accounts">
          {DEMO_ACCOUNTS.map((a) => {
            const Icon = ICONS[a.role];
            return (
              <button
                key={a.role}
                type="button"
                onClick={() => loginAsDemo(a.email)}
                disabled={f.submitting}
                aria-label={tr("Se connecter avec le compte de démonstration {0}", a.label)}
              >
                <Icon size={18} aria-hidden="true" />
                {a.label}
              </button>
            );
          })}
        </div>
        <p className="micro muted center">
          {tr("Mot de passe commun")} <span className="mono">{DEMO_PASSWORD}</span>
        </p>
      </form>
    </main>
  );
}
