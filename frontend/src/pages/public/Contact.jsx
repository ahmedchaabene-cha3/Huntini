import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import Button from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/Feedback";
import { Counter, ErrorSummary, Field } from "../../components/ui/Field";
import { PageHero } from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useForm } from "../../hooks/useForm";
import { publicApi } from "../../services/endpoints";
import { tr } from "../../i18n";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  useDocumentTitle(
    "Contact",
    tr(
      "Contactez l’équipe Huntini : proposer un programme, poser une question ou signaler une faille de la plateforme.",
    ),
  );
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [sent, setSent] = useState(false);
  const f = useForm({
    name: user?.public_name || "",
    email: user?.email || "",
    subject: params.get("sujet") || "program",
    message: "",
  });

  const onSubmit = f.submit(
    (v) => ({
      name: !v.name.trim() && tr("Indiquez votre nom."),
      email: !EMAIL_RE.test(v.email) && tr("Adresse email invalide."),
      message:
        v.message.trim().length < 20 &&
        tr("Votre message est un peu court (20 caractères minimum)."),
    }),
    async (v) => {
      await publicApi.contact(v);
      setSent(true);
    },
  );

  const security = f.values.subject === "security";
  return (
    <main>
      <PageHero
        title="Contact"
        lead={tr("Une question, une demande de partenariat ou un programme à proposer ?")}
      />
      <section className="band">
        <div className="wrap split">
          {sent ? (
            <div className="card" role="status">
              <EmptyState
                icon={CheckCircle2}
                title={tr("Message envoyé")}
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSent(false);
                      f.set("message", "");
                    }}
                  >
                    {tr("Écrire un autre message")}
                  </Button>
                }
              >
                {tr("Merci, nous répondons sous 48 h ouvrées à")} {f.values.email}.
              </EmptyState>
            </div>
          ) : (
            <form className="card stack" onSubmit={onSubmit} noValidate>
              <h2 className="sr-only">{tr("Formulaire de contact")}</h2>
              <ErrorSummary message={f.formError} />
              <div className="grid g2">
                <Field id="f-name" label={tr("Nom")} error={f.errors.name}>
                  <input className="input" autoComplete="name" {...f.bind("name")} />
                </Field>
                <Field id="f-email" label="Email" error={f.errors.email}>
                  <input className="input" type="email" autoComplete="email" {...f.bind("email")} />
                </Field>
              </div>
              <Field id="f-subject" label={tr("Sujet")} error={f.errors.subject}>
                <select className="input" {...f.bind("subject")}>
                  <option value="program">{tr("Proposer un programme")}</option>
                  <option value="report">{tr("Question sur un rapport")}</option>
                  <option value="security">{tr("Signaler une faille de Huntini")}</option>
                  <option value="other">{tr("Autre demande")}</option>
                </select>
              </Field>
              <Field
                id="f-message"
                label="Message"
                error={f.errors.message}
                counter={<Counter value={f.values.message} max={4000} />}
              >
                <textarea className="input" maxLength={4000} {...f.bind("message")} />
              </Field>
              <div>
                <Button type="submit" loading={f.submitting}>
                  {tr("Envoyer le message")}
                </Button>
              </div>
            </form>
          )}
          <aside className={`card stack security-note${security ? " is-active page-enter" : ""}`}>
            <div className="row row-s">
              <ShieldAlert size={20} aria-hidden="true" className="tone-critical" />
              <h2 className="h3">{tr("Signaler une faille de Huntini")}</h2>
            </div>
            <p className="muted small">
              {tr(
                "Une faille sur la plateforme elle-même se signale par ce formulaire, sujet « Signaler une faille de Huntini » : ne publiez aucun détail ailleurs.",
              )}
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
