import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useForm } from "../../hooks/useForm";
import { authApi } from "../../services/endpoints";
import { ORG_TYPES, SKILLS, STUDY_LEVELS } from "../../utils/constants";
import { linkError } from "../../utils/links";
import AvatarPicker from "../hunter/AvatarPicker";
import Button from "../ui/Button";
import { Counter, ErrorSummary, Field } from "../ui/Field";
import { tr } from "../../i18n";

const COMMON = ["avatar", "display_name", "bio", "website", "linkedin"];
const STUDENT = [
  "first_name",
  "last_name",
  "show_real_name",
  "university",
  "field_of_study",
  "study_level",
  "skills",
  "github",
];
const ORGANIZATION = ["org_type", "city", "contact_person", "contact_email"];

/** Champ texte facultatif relie au formulaire f ; les autres props vont a l'input. */
function TextField({ f, name, label, hint, ...input }) {
  return (
    <Field id={`f-${name}`} label={label} hint={hint} optional error={f.errors[name]}>
      <input className="input" {...input} {...f.bind(name)} />
    </Field>
  );
}

/** Liste deroulante facultative ; options : [valeur, libelle][]. */
function SelectField({ f, name, label, options }) {
  return (
    <Field id={`f-${name}`} label={label} optional error={f.errors[name]}>
      <select className="input" {...f.bind(name)}>
        <option value="">{tr("Non précisé")}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

function AccountFields({ user, organization }) {
  return (
    <div className="grid g2">
      <Field
        id="f-username"
        label={organization ? tr("Identifiant") : tr("Pseudo")}
        hint={tr("Public, non modifiable.")}
      >
        <input id="f-username" className="input" value={user.username} disabled />
      </Field>
      <Field
        id="f-email"
        label={tr("Email de connexion")}
        hint={
          user.email_verified
            ? tr("Privé, adresse vérifiée, non modifiable.")
            : tr("Privé, adresse non vérifiée, non modifiable.")
        }
      >
        <input id="f-email" className="input" value={user.email} disabled />
      </Field>
    </div>
  );
}

function StudentFields({ f }) {
  const skills = f.values.skills;
  const toggle = (value) =>
    f.set(
      "skills",
      skills.includes(value) ? skills.filter((s) => s !== value) : [...skills, value],
    );
  return (
    <>
      <div className="grid g2">
        <TextField
          f={f}
          name="university"
          label={tr("Établissement")}
          maxLength={120}
          autoComplete="organization"
        />
        <TextField f={f} name="field_of_study" label={tr("Filière")} maxLength={120} />
      </div>
      <SelectField f={f} name="study_level" label={tr("Niveau d’études")} options={STUDY_LEVELS} />
      <div>
        <fieldset className="plain-fieldset field">
          <legend className="lab">
            {tr("Compétences")} <span className="opt">{tr("(facultatif)")}</span>
          </legend>
          <div className="row">
            {SKILLS.map(([value, label]) => (
              <label key={value} className="row row-s small">
                <input
                  type="checkbox"
                  checked={skills.includes(value)}
                  onChange={() => toggle(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </>
  );
}

/**
 * Formulaire du profil, partage par les espaces etudiant et organisation, en trois parties :
 * informations personnelles (ou de contact), profil public, liens.
 * Apres enregistrement, l'utilisateur du contexte est mis a jour (en-tete compris).
 *
 * Props : organization (champs et libelles d'une organisation au lieu de ceux d'un etudiant).
 */
export default function ProfileForm({ organization = false }) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const names = [...COMMON, ...(organization ? ORGANIZATION : STUDENT)];
  const empty = { skills: [], show_real_name: false };
  const f = useForm(Object.fromEntries(names.map((n) => [n, user[n] ?? empty[n] ?? ""])));
  const onSubmit = f.submit(
    (v) => ({
      display_name:
        organization && !v.display_name.trim() && tr("Indiquez le nom de l’organisation."),
      website: linkError(v.website),
      github: linkError(v.github, "github.com"),
      linkedin: linkError(v.linkedin, "linkedin.com"),
    }),
    async (v) => {
      const { user: u } = await authApi.updateMe(v);
      setUser(u);
      toast.success(tr("Profil enregistré."));
    },
  );

  return (
    <form className="stack-l" onSubmit={onSubmit} noValidate>
      <ErrorSummary message={f.formError} />
      <section className="card stack">
        <h2>{organization ? tr("Compte et contact") : tr("Informations personnelles")}</h2>
        <AccountFields user={user} organization={organization} />
        {organization ? (
          <div className="grid g2">
            <TextField
              f={f}
              name="contact_person"
              label={tr("Personne à contacter")}
              hint={tr("Visible uniquement par vous et l’équipe Huntini.")}
              maxLength={120}
            />
            <TextField
              f={f}
              name="contact_email"
              label={tr("Email de contact")}
              hint={tr("Affiché sur vos programmes.")}
              type="email"
            />
          </div>
        ) : (
          <>
            <div className="grid g2">
              <TextField
                f={f}
                name="first_name"
                label={tr("Prénom")}
                maxLength={150}
                autoComplete="given-name"
              />
              <TextField
                f={f}
                name="last_name"
                label={tr("Nom de famille")}
                maxLength={150}
                autoComplete="family-name"
              />
            </div>
            <label className="row small">
              <input
                type="checkbox"
                checked={f.values.show_real_name}
                onChange={(e) => f.set("show_real_name", e.target.checked)}
              />
              <span>{tr("Afficher mon nom et mon prénom sur mon profil public")}</span>
            </label>
          </>
        )}
      </section>
      <section className="card stack">
        <h2>{tr("Profil public")}</h2>
        <AvatarPicker f={f} organization={organization} />
        {organization ? (
          <>
            <Field
              id="f-display_name"
              label={tr("Nom de l’organisation")}
              error={f.errors.display_name}
            >
              <input
                className="input"
                maxLength={120}
                autoComplete="organization"
                {...f.bind("display_name")}
              />
            </Field>
            <div className="grid g2">
              <SelectField f={f} name="org_type" label="Type" options={ORG_TYPES} />
              <TextField f={f} name="city" label={tr("Ville")} maxLength={80} />
            </div>
          </>
        ) : (
          <StudentFields f={f} />
        )}
        <Field
          id="f-bio"
          label={organization ? tr("Présentation") : "Bio"}
          optional
          error={f.errors.bio}
          counter={<Counter value={f.values.bio} max={600} />}
        >
          <textarea
            className="input"
            maxLength={600}
            placeholder={
              organization
                ? tr("Ce que fait votre organisation")
                : tr("Vos domaines de prédilection, vos CTF…")
            }
            {...f.bind("bio")}
          />
        </Field>
      </section>
      <section className="card stack">
        <h2>{tr("Liens publics")}</h2>
        <TextField
          f={f}
          name="website"
          label={organization ? tr("Site web") : "Portfolio"}
          type="url"
          autoComplete="url"
          placeholder="https://"
        />
        <div className="grid g2">
          {!organization && (
            <TextField
              f={f}
              name="github"
              label="GitHub"
              type="url"
              placeholder="https://github.com/…"
            />
          )}
          <TextField
            f={f}
            name="linkedin"
            label="LinkedIn"
            type="url"
            placeholder="https://www.linkedin.com/…"
          />
        </div>
      </section>
      <div>
        <Button type="submit" loading={f.submitting}>
          {tr("Enregistrer")}
        </Button>
      </div>
    </form>
  );
}
