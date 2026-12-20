import { useAuth } from "../../context/AuthContext";
import { ORG_TYPES, REWARD_MAX, REWARD_TYPES, SEVERITIES } from "../../utils/constants";
import { suggestedAmounts } from "../../utils/rewards";
import Button from "../ui/Button";
import { Field } from "../ui/Field";
import { RewardTitle } from "./RewardIcon";
import { tr } from "../../i18n";

/** Champs « Recompense » du formulaire d'un programme. Props : f (useForm). */
export default function RewardFields({ f }) {
  const { user } = useAuth();
  const type = f.values.reward_type;
  const orgType = ORG_TYPES.find(([value]) => value === user?.org_type)?.[1];
  const suggest = () => f.setValues((v) => ({ ...v, ...suggestedAmounts(user?.org_type) }));

  function changeType(e) {
    f.set("reward_type", e.target.value);
    const empty = SEVERITIES.every((s) => !Number(f.values[`reward_${s.value}`]));
    if (e.target.value === "money" && empty) suggest();
  }

  return (
    <>
      <Field
        id="f-reward_type"
        label={tr("Récompense")}
        error={f.errors.reward_type}
        hint={tr(
          "Affichée avant les tests. La modifier ne change rien pour les rapports déjà envoyés.",
        )}
      >
        <select className="input" {...f.bind("reward_type")} onChange={changeType}>
          {REWARD_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <RewardTitle type={type} />
      {type === "money" && (
        <fieldset className="plain-fieldset">
          <legend className="small mb-2">
            {tr("Montant par faille validée : de 200 à 2 000 DT, ou 0 pour des points seulement.")}
          </legend>
          <div className="grid g2">
            {SEVERITIES.map((s) => (
              <Field
                key={s.value}
                id={`f-reward_${s.value}`}
                label={`${s.label} (DT)`}
                error={f.errors[`reward_${s.value}`]}
              >
                <input
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={REWARD_MAX}
                  step="1"
                  {...f.bind(`reward_${s.value}`)}
                />
              </Field>
            ))}
          </div>
          <div className="row mt-3">
            <Button variant="secondary" size="sm" onClick={suggest}>
              {tr("Utiliser les montants conseillés")}
            </Button>
            <span className="micro muted">
              {orgType
                ? tr("Selon la gravité et votre type d’organisation ({0}).", orgType)
                : tr(
                    "Selon la gravité. Précisez votre type d’organisation dans votre profil pour les affiner.",
                  )}
            </span>
          </div>
        </fieldset>
      )}
      {type !== "none" && (
        <Field
          id="f-reward_details"
          label={type === "gift" ? tr("Description du cadeau") : tr("Précisions")}
          optional={type !== "gift"}
          error={f.errors.reward_details}
        >
          <input
            className="input"
            maxLength={200}
            placeholder={
              {
                money: tr("Ex. : versement sous deux semaines"),
                gift: tr("Ex. : t-shirt et entrée au prochain événement"),
                certificate: tr("Ex. : attestation signée par le bureau"),
              }[type]
            }
            {...f.bind("reward_details")}
          />
        </Field>
      )}
    </>
  );
}
