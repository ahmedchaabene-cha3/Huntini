import { useToast } from "../../context/ToastContext";
import { useForm } from "../../hooks/useForm";
import { authApi } from "../../services/endpoints";
import Button from "../ui/Button";
import { ErrorSummary, Field, PasswordInput } from "../ui/Field";
import { passwordError } from "../../utils/validation";
import { tr } from "../../i18n";

/** Changement de mot de passe (espaces etudiant et organisation). Sans props. */
export default function PasswordForm() {
  const toast = useToast();
  const f = useForm({ current_password: "", new_password: "", confirm: "" });
  const onSubmit = f.submit(
    (v) => ({
      current_password: !v.current_password && tr("Indiquez votre mot de passe actuel."),
      new_password: passwordError(v.new_password),
      confirm: v.confirm !== v.new_password && tr("Les deux mots de passe diffèrent."),
    }),
    async (v) => {
      await authApi.changePassword({
        current_password: v.current_password,
        new_password: v.new_password,
      });
      f.setValues({ current_password: "", new_password: "", confirm: "" });
      toast.success(tr("Mot de passe modifié."));
    },
  );
  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <h2>{tr("Mot de passe")}</h2>
      <ErrorSummary message={f.formError} />
      <Field
        id="f-current_password"
        label={tr("Mot de passe actuel")}
        error={f.errors.current_password}
      >
        <PasswordInput autoComplete="current-password" {...f.bind("current_password")} />
      </Field>
      <div className="grid g2">
        <Field id="f-new_password" label={tr("Nouveau mot de passe")} error={f.errors.new_password}>
          <PasswordInput autoComplete="new-password" showStrength {...f.bind("new_password")} />
        </Field>
        <Field id="f-confirm" label="Confirmation" error={f.errors.confirm}>
          <PasswordInput autoComplete="new-password" {...f.bind("confirm")} />
        </Field>
      </div>
      <div>
        <Button type="submit" variant="secondary" loading={f.submitting}>
          {tr("Changer le mot de passe")}
        </Button>
      </div>
    </form>
  );
}
