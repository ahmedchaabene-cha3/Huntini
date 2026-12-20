import { useState } from "react";
import { Banknote, Check, Flag, RotateCcw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { reportApi } from "../../services/endpoints";
import { formatDate, rewardLabel } from "../../utils/format";
import Button from "../ui/Button";
import { RewardChip } from "../ui/Chips";
import ConfirmDialog from "../ui/ConfirmDialog";
import { Counter, Field } from "../ui/Field";
import Notice from "../ui/Notice";
import { RewardTitle } from "./RewardIcon";
import { tr } from "../../i18n";

const CONFIRM = {
  pay: {
    title: tr("Déclarer la récompense versée ?"),
    label: tr("Oui, elle est versée"),
    text: tr("L’étudiant devra confirmer qu’il l’a bien reçue."),
    done: tr("Versement déclaré."),
  },
  confirm: {
    title: tr("Confirmer la réception ?"),
    label: tr("Oui, je l’ai reçue"),
    text: tr("Cette confirmation est définitive : vous ne pourrez plus signaler de problème."),
    done: tr("Réception confirmée."),
  },
};
const DONE = {
  dispute: tr("Problème signalé à l’équipe Huntini."),
  owed: tr("Décision envoyée : la récompense reste à verser."),
  settled: tr("Décision envoyée : récompense considérée comme reçue."),
};

/** Phrase d'explication, selon l'etat de la recompense et le role de la personne connectee. */
function explain(reward, role) {
  const student = role === "student";
  if (reward.status === "due")
    return student
      ? tr(
          "L’organisation doit vous remettre cette récompense. Sans nouvelles, vous pourrez le signaler à partir du {0}.",
          formatDate(reward.disputable_at),
        )
      : tr(
          "Convenez du mode de remise avec l’étudiant dans les échanges, puis déclarez le versement ici.",
        );
  if (reward.status === "paid")
    return student
      ? tr("L’organisation déclare avoir versé la récompense. L’avez-vous reçue ?")
      : tr("En attente de la confirmation de l’étudiant.");
  if (reward.status === "received") return tr("Reçue le {0}.", formatDate(reward.received_at));
  return tr("L’équipe Huntini examine le problème et tranchera.");
}

/**
 * Suivi de la recompense d'un rapport, commun aux trois roles : les boutons affiches
 * viennent de permissions.reward_actions, calcule par le serveur.
 * Props : report, setReport. N'affiche rien si le rapport n'a pas de recompense.
 */
export default function RewardPanel({ report, setReport }) {
  const { user } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(null); // action a confirmer : "pay" | "confirm"
  const [open, setOpen] = useState(false); // formulaire de signalement
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);
  const reward = report.reward;
  if (!reward) return null;
  const actions = report.permissions.reward_actions;
  const can = (a) => actions.includes(a);
  const arbitrating = can("owed");

  async function run(action) {
    const min = action === "dispute" ? 20 : 1;
    if (!CONFIRM[action] && note.trim().length < min) {
      setError(
        action === "dispute"
          ? tr("Expliquez le problème (20 caractères minimum).")
          : tr("Motivez la décision : elle est transmise aux deux parties."),
      );
      document.getElementById("reward-note")?.focus();
      return;
    }
    setBusy(action);
    try {
      setReport(await reportApi.reward(report.id, { action, note: note.trim() }));
      toast.success(CONFIRM[action]?.done || DONE[action]);
      setNote("");
      setOpen(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
      setPending(null);
    }
  }

  return (
    <div className="card stack">
      <h2 className="h3">{tr("Récompense")}</h2>
      <div className="row between">
        <RewardTitle type={reward.type}>{rewardLabel(reward)}</RewardTitle>
        <RewardChip value={reward.status} />
      </div>
      <p className="small muted">{explain(reward, user?.role)}</p>
      {reward.status === "due" && (
        <p className="micro muted">
          {tr(
            "Huntini ne gère pas l’argent : n’écrivez jamais de coordonnées bancaires dans les échanges.",
          )}
        </p>
      )}
      {reward.dispute_reason && (
        <Notice tone="info">
          <strong>{tr("Problème signalé :")}</strong> {reward.dispute_reason}
        </Notice>
      )}
      {reward.resolution_note && (
        <Notice tone="ok">
          <strong>{tr("Décision de Huntini :")}</strong> {reward.resolution_note}
        </Notice>
      )}
      {can("pay") && (
        <Button block icon={Banknote} onClick={() => setPending("pay")}>
          {tr("Déclarer versée")}
        </Button>
      )}
      {can("confirm") && (
        <Button variant="success" block icon={Check} onClick={() => setPending("confirm")}>
          {tr("J’ai reçu la récompense")}
        </Button>
      )}
      {can("dispute") && !open && (
        <Button variant="secondary" block icon={Flag} onClick={() => setOpen(true)}>
          {tr("Signaler un problème")}
        </Button>
      )}
      {((can("dispute") && open) || arbitrating) && (
        <>
          <Field
            id="reward-note"
            label={arbitrating ? tr("Motivation de la décision") : tr("Que s’est-il passé ?")}
            error={error}
            counter={<Counter value={note} max={2000} />}
          >
            <textarea
              id="reward-note"
              className="input textarea-m"
              maxLength={2000}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError("");
              }}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "reward-note-err" : undefined}
            />
          </Field>
          {arbitrating ? (
            <>
              <Button
                block
                icon={RotateCcw}
                loading={busy === "owed"}
                disabled={!!busy}
                onClick={() => run("owed")}
              >
                {tr("Elle reste à verser")}
              </Button>
              <Button
                variant="secondary"
                block
                icon={Check}
                loading={busy === "settled"}
                disabled={!!busy}
                onClick={() => run("settled")}
              >
                {tr("Elle a été reçue")}
              </Button>
            </>
          ) : (
            <div className="row">
              <Button loading={busy === "dispute"} onClick={() => run("dispute")}>
                {tr("Envoyer")}
              </Button>
              <Button variant="ghost" disabled={!!busy} onClick={() => setOpen(false)}>
                {tr("Annuler")}
              </Button>
            </div>
          )}
        </>
      )}
      <ConfirmDialog
        open={!!pending}
        title={CONFIRM[pending]?.title}
        confirmLabel={CONFIRM[pending]?.label}
        tone="success"
        busy={!!busy}
        onConfirm={() => run(pending)}
        onClose={() => setPending(null)}
      >
        <p>
          <strong>{rewardLabel(reward)}</strong>. {CONFIRM[pending]?.text}
        </p>
      </ConfirmDialog>
    </div>
  );
}
