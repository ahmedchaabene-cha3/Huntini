import { useCallback, useState } from "react";
import { ApiError } from "../services/api";
import { tr } from "../i18n";

/** Etat d'un formulaire + erreurs par champ (client et serveur) + envoi. */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const set = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, []);

  const bind = useCallback(
    (name) => ({
      name,
      id: `f-${name}`,
      value: values[name] ?? "",
      onChange: (e) => set(name, e.target.type === "checkbox" ? e.target.checked : e.target.value),
      "aria-invalid": errors[name] ? "true" : undefined,
      "aria-describedby": errors[name] ? `f-${name}-err` : undefined,
    }),
    [values, errors, set],
  );

  /** validate(values) -> {champ: message} ; action(values) -> Promise */
  const submit = useCallback(
    (validate, action) => async (e) => {
      e?.preventDefault();
      setFormError("");
      const clientErrors = validate ? validate(values) : {};
      const has = Object.values(clientErrors).some(Boolean);
      setErrors(clientErrors);
      if (has) {
        focusFirstError(clientErrors);
        return;
      }
      setSubmitting(true);
      try {
        await action(values);
      } catch (err) {
        if (err instanceof ApiError) {
          const serverErrors = Object.fromEntries(
            Object.entries(err.errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
          );
          setErrors(serverErrors);
          setFormError(Object.keys(serverErrors).length ? "" : err.message);
          focusFirstError(serverErrors);
        } else {
          setFormError(tr("Une erreur inattendue est survenue."));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [values],
  );

  return {
    values,
    set,
    setValues,
    errors,
    setErrors,
    bind,
    submit,
    submitting,
    formError,
    setFormError,
  };
}

function focusFirstError(errors) {
  const first = Object.keys(errors).find((k) => errors[k]);
  if (first) requestAnimationFrame(() => document.getElementById(`f-${first}`)?.focus());
}
