// Regles d'affichage et de saisie des recompenses (montants en dinars tunisiens).
import { REWARD_MAX, REWARD_MIN, REWARD_SUGGESTED, REWARD_TYPE, SEVERITIES } from "./constants";
import { formatDT } from "./format";
import { locale, tr } from "../i18n";

/** Resume court d'une offre (carte de programme) ; "" si le programme ne donne que des points. */
export function offerSummary(reward) {
  if (!reward || reward.type === "none") return "";
  if (reward.type !== "money") return REWARD_TYPE[reward.type];
  const amounts = Object.values(reward.amounts).filter(Boolean);
  const [min, max] = [Math.min(...amounts), Math.max(...amounts)];
  return min === max
    ? formatDT(max)
    : tr("De {0} à {1}", min.toLocaleString(locale), formatDT(max));
}

/** Champs du formulaire aux montants conseilles pour ce type d'organisation. */
export function suggestedAmounts(orgType) {
  const amounts = REWARD_SUGGESTED[orgType] ?? REWARD_SUGGESTED.other;
  return Object.fromEntries(SEVERITIES.map((s, i) => [`reward_${s.value}`, amounts[i]]));
}

/** Ce que rapporte une faille de cette gravite, en plus des points ; "" si rien. */
export function offerFor(reward, severity) {
  if (!reward?.type || reward.type === "none") return "";
  if (reward.type !== "money") return reward.details || REWARD_TYPE[reward.type];
  const amount = reward.amounts[severity];
  return amount ? formatDT(amount) : "";
}

/** Controles avant envoi (le serveur les refait) : { champ: message }. */
export function rewardErrors(v) {
  const errors = {};
  if (v.reward_type === "gift" && !v.reward_details.trim())
    errors.reward_details = tr("Décrivez le cadeau.");
  if (v.reward_type !== "money") return errors;
  const amounts = SEVERITIES.map((s) => Number(v[`reward_${s.value}`] || 0));
  SEVERITIES.forEach((s, i) => {
    const n = amounts[i];
    if (n !== 0 && (!Number.isInteger(n) || n < REWARD_MIN || n > REWARD_MAX))
      errors[`reward_${s.value}`] = tr(
        "Nombre entier entre {0} et {1}, ou 0.",
        REWARD_MIN,
        REWARD_MAX,
      );
    else if (amounts[i] < amounts[i + 1])
      errors[`reward_${s.value}`] = tr("Une faille plus grave ne peut pas être moins récompensée.");
  });
  if (!amounts.some(Boolean))
    errors.reward_critical = tr("Indiquez au moins un montant en dinars.");
  return errors;
}
