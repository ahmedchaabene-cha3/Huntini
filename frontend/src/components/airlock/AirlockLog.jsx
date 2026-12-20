import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { orgApi } from "../../services/endpoints";
import { formatDate, plural } from "../../utils/format";
import Button from "../ui/Button";
import { Avatar } from "../ui/Chips";
import { tr } from "../../i18n";

/** Registre du sas : qui a un acces, combien de telechargements ; l'organisation peut le retirer. */
export default function AirlockLog({ programId }) {
  const toast = useToast();
  const { data, setData } = useAsync(() => orgApi.accessLog(programId), [programId]);
  const [busy, setBusy] = useState(null);

  async function toggle(a) {
    setBusy(a.username);
    try {
      setData(await orgApi.setAccess(programId, { username: a.username, revoked: !a.revoked }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="stack">
      <h2 className="h3">{tr("Registre du sas")}</h2>
      {!data?.length ? (
        <p className="muted small">{tr("Personne n’a encore ouvert le sas.")}</p>
      ) : (
        <ul className="stack airlock-log">
          {data.map((a) => (
            <li key={a.username} className="row row-s">
              <Avatar avatar={a.avatar} initials={a.initials} />
              <span className="grow small">
                <strong>{a.username}</strong>
                <span className="micro muted block">
                  {formatDate(a.accepted_at)} · {plural(a.downloads, "téléchargement")}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                loading={busy === a.username}
                onClick={() => toggle(a)}
                aria-label={
                  a.revoked
                    ? tr("Rétablir l’accès de {0}", a.username)
                    : tr("Retirer l’accès de {0}", a.username)
                }
              >
                {a.revoked ? tr("Rétablir") : tr("Retirer")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
