import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, GraduationCap } from "lucide-react";
import Button from "../../components/ui/Button";
import { ErrorSummary, Field, PasswordInput } from "../../components/ui/Field";
import Logo from "../../components/ui/Logo";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { authApi, publicApi } from "../../services/endpoints";
import { tr } from "../../i18n";

const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

export default function Register() {
  useDocumentTitle(
    tr("Créer un compte"),
    tr(
      "Créez un compte Huntini : étudiant (adresse universitaire) ou organisation qui publie un programme.",
    ),
  );
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const f = useForm({
    role: params.get("role") === "organization" ? "organization" : "student",
    username: "",
    display_name: "",
    email: "",
    password: "",
    accept_rules: false,
  });
  const student = f.values.role === "student";
  // Domaines acceptes : fournis par le serveur (reglage UNIVERSITY_EMAIL_DOMAINS).
  const [domains, setDomains] = useState([]);
  useEffect(() => {
    publicApi
      .meta()
      .then((m) => setDomains(m.university_domains || []))
      .catch(() => {});
  }, []);
  const domainOk = (d) => !domains.length || domains.some((x) => d === x || d?.endsWith("." + x));
  const domainList = domains.map((d) => "@" + d).join(", ");

  const onSubmit = f.submit(
    (v) => {
      const domain = v.email.split("@")[1]?.toLowerCase();
      return {
        username:
          !USERNAME_RE.test(v.username) &&
          tr("3 à 30 caractères : lettres minuscules, chiffres et _."),
        email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)
          ? tr("Adresse email invalide.")
          : student && !domainOk(domain)
            ? tr("Utilisez votre adresse universitaire ({0}).", domainList)
            : null,
        password: v.password.length < 12 && tr("12 caractères minimum."),
        accept_rules: !v.accept_rules && tr("Vous devez accepter les règles d’engagement."),
        ...(!student && !v.display_name.trim()
          ? { display_name: tr("Indiquez le nom de l’organisation.") }
          : {}),
      };
    },
    async (v) => {
      // Le serveur ouvre la session ; on quitte la page invite avant de mettre a jour l'utilisateur.
      await authApi.register(v);
      navigate("/inscription/verification", { replace: true });
      refresh().catch(() => {});
    },
  );

  return (
    <main className="auth">
      <form className="card stack" onSubmit={onSubmit} noValidate>
        <div className="auth-head">
          <Logo />
          <h1>{tr("Créer un compte")}</h1>
        </div>
        <ErrorSummary message={f.formError} />
        <fieldset className="plain-fieldset">
          <legend className="sr-only">{tr("Type de compte")}</legend>
          <div className="grid g2">
            <label className="choice-card">
              <input
                type="radio"
                name="role"
                checked={student}
                onChange={() => f.set("role", "student")}
              />
              <span>
                <strong>
                  <GraduationCap size={16} aria-hidden="true" className="icon-inline" />
                  {tr("Étudiant")}
                </strong>
                <span className="muted">{tr("Je cherche des failles")}</span>
              </span>
            </label>
            <label className="choice-card">
              <input
                type="radio"
                name="role"
                checked={!student}
                onChange={() => f.set("role", "organization")}
              />
              <span>
                <strong>
                  <Building2 size={16} aria-hidden="true" className="icon-inline" />
                  {tr("Organisation")}
                </strong>
                <span className="muted">{tr("Je publie un programme")}</span>
              </span>
            </label>
          </div>
        </fieldset>
        {!student && (
          <Field
            id="f-display_name"
            label={tr("Nom de l’organisation")}
            error={f.errors.display_name}
          >
            <input className="input" autoComplete="organization" {...f.bind("display_name")} />
          </Field>
        )}
        <Field
          id="f-username"
          label={student ? tr("Pseudo public") : tr("Identifiant")}
          error={f.errors.username}
          hint={tr("Lettres minuscules, chiffres et _ ; visible dans le classement.")}
        >
          <input
            className="input"
            autoComplete="username"
            {...f.bind("username")}
            onChange={(e) => f.set("username", e.target.value.toLowerCase())}
          />
        </Field>
        <Field
          id="f-email"
          label={student ? tr("Email universitaire") : tr("Email de contact")}
          error={f.errors.email}
          hint={
            student && domains.length
              ? tr("Domaines acceptés : {0}. Un lien de vérification sera envoyé.", domainList)
              : tr("Un lien de vérification sera envoyé à cette adresse.")
          }
        >
          <input
            className="input"
            type="email"
            autoComplete="email"
            placeholder={student ? "prenom.nom@universite.example" : "contact@organisation.example"}
            {...f.bind("email")}
          />
        </Field>
        <Field
          id="f-password"
          label={tr("Mot de passe")}
          error={f.errors.password}
          hint={tr("12 caractères minimum.")}
        >
          <PasswordInput autoComplete="new-password" showStrength {...f.bind("password")} />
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
            <span>
              {tr("J’accepte les")}{" "}
              <Link to="/comment-ca-marche#regles" target="_blank">
                {tr("règles d’engagement")}
                <span className="sr-only"> {tr("(nouvel onglet)")}</span>
              </Link>
              .
            </span>
          </label>
          {f.errors.accept_rules && (
            <span className="err" id="f-accept_rules-err" role="alert">
              {f.errors.accept_rules}
            </span>
          )}
        </div>
        <Button type="submit" block loading={f.submitting}>
          {tr("Créer mon compte")}
        </Button>
        <p className="muted small center">
          {tr("Déjà inscrit ?")} <Link to="/connexion">{tr("Se connecter")}</Link>
        </p>
      </form>
    </main>
  );
}
