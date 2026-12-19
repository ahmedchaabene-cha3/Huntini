import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useForm } from "../../hooks/useForm";
import { authApi } from "../../services/endpoints";
import Button from "../ui/Button";
import { Counter, ErrorSummary, Field } from "../ui/Field";

/**
 * Formulaire du profil public, partage par les espaces etudiant et organisation.
 * Apres enregistrement, l'utilisateur du contexte est mis a jour (en-tete compris).
 *
 * Props : organization (affiche le nom de l'organisation et adapte les libelles).
 */
export default function ProfileForm({ organization = false }) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const f = useForm({ display_name: user.display_name, bio: user.bio, website: user.website });
  const onSubmit = f.submit(
    (v) => ({
      website:
        v.website &&
        !/^https?:\/\/\S+\.\S+/.test(v.website) &&
        "Adresse web complète attendue (https://…).",
      display_name: organization && !v.display_name.trim() && "Indiquez le nom de l’organisation.",
    }),
    async (v) => {
      const { user: u } = await authApi.updateMe(v);
      setUser(u);
      toast.success("Profil enregistré.");
    },
  );
  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <h2>{organization ? "Informations publiques" : "Profil public"}</h2>
      <ErrorSummary message={f.formError} />
      <div className="grid g2">
        <Field
          id="f-username"
          label={organization ? "Identifiant" : "Pseudo"}
          hint="Non modifiable."
        >
          <input id="f-username" className="input" value={user.username} disabled />
        </Field>
        <Field
          id="f-email"
          label="Email"
          hint={user.email_verified ? "Adresse vérifiée." : "Adresse non vérifiée."}
        >
          <input id="f-email" className="input" value={user.email} disabled />
        </Field>
      </div>
      {organization && (
        <Field id="f-display_name" label="Nom de l’organisation" error={f.errors.display_name}>
          <input className="input" autoComplete="organization" {...f.bind("display_name")} />
        </Field>
      )}
      <Field
        id="f-bio"
        label={organization ? "Présentation" : "Bio"}
        optional
        counter={<Counter value={f.values.bio} max={600} />}
      >
        <textarea
          className="input"
          maxLength={600}
          placeholder={
            organization
              ? "Ce que fait votre organisation"
              : "Vos domaines de prédilection, vos CTF…"
          }
          {...f.bind("bio")}
        />
      </Field>
      <Field
        id="f-website"
        label={organization ? "Site web" : "Portfolio"}
        optional
        error={f.errors.website}
      >
        <input
          className="input"
          type="url"
          autoComplete="url"
          placeholder="https://"
          {...f.bind("website")}
        />
      </Field>
      <div>
        <Button type="submit" loading={f.submitting}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
