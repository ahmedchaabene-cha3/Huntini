import { useEffect, useState } from "react";
import { Users as UsersIcon } from "lucide-react";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import SearchField from "../../components/ui/SearchField";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import TableScroll from "../../components/ui/TableScroll";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/endpoints";
import { ROLE_LABEL } from "../../utils/constants";
import { formatDate, plural } from "../../utils/format";
import { asPage } from "../../utils/pagination";

const ROLES = [
  ["", "Tous"],
  ["student", "Étudiants"],
  ["organization", "Organisations"],
  ["admin", "Administrateurs"],
];
const DEFAULTS = { q: "", role: "" };

export default function Users() {
  useDocumentTitle("Utilisateurs");
  const { user: me } = useAuth();
  const toast = useToast();
  const [{ q, role, page }, update] = useUrlFilters(DEFAULTS);
  const [text, setText] = useState(q);
  const [busy, setBusy] = useState(null); // "<id>:<champ>" en cours d'envoi
  const [suspending, setSuspending] = useState(null); // utilisateur a confirmer

  useEffect(() => {
    if (text.trim() === q) return undefined;
    const t = setTimeout(() => update({ q: text.trim() }), 250);
    return () => clearTimeout(t);
  }, [text, q, update]);

  const { data, loading, error, reload, setData } = useAsync(
    () => adminApi.users({ role, q, page }),
    [role, q, page],
  );
  const list = asPage(data);

  async function toggle(u, field) {
    setBusy(`${u.id}:${field}`);
    try {
      const updated = await adminApi.updateUser(u.id, { [field]: !u[field] });
      // Mise a jour de la ligne sans recharger la liste.
      setData((d) => ({ ...d, results: d.results.map((r) => (r.id === u.id ? updated : r)) }));
      toast.success(
        field === "is_active"
          ? updated.is_active
            ? `${u.username} réactivé.`
            : `${u.username} suspendu : il ne peut plus se connecter.`
          : `Email de ${u.username} ${updated.email_verified ? "vérifié" : "non vérifié"}.`,
      );
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
      setSuspending(null);
    }
  }

  return (
    <>
      <PageHeader title="Utilisateurs" sub={data && plural(list.count, "compte")} />
      <div className="toolbar">
        <SearchField
          label="Rechercher un utilisateur"
          placeholder="Pseudo, email, nom"
          value={text}
          onChange={setText}
        />
        <SegmentedFilter
          label="Filtrer par rôle"
          options={ROLES}
          value={role}
          onChange={(v) => update({ role: v })}
        />
      </div>
      {loading && !data ? (
        <SkeletonTable rows={8} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className={`card flush${loading ? " is-reloading" : ""}`} aria-busy={loading}>
            {list.results.length ? (
              <TableScroll label="Utilisateurs">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Compte</th>
                      <th scope="col" className="hide-s">
                        Rôle
                      </th>
                      <th scope="col" className="hide-s">
                        Inscrit le
                      </th>
                      <th scope="col">Email</th>
                      <th scope="col">État</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.results.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.public_name}</strong>
                          <div className="muted small">
                            {u.username !== u.public_name ? `${u.username} · ` : ""}
                            {u.email}
                          </div>
                        </td>
                        <td className="hide-s">{ROLE_LABEL[u.role]}</td>
                        <td className="hide-s muted">{formatDate(u.date_joined)}</td>
                        <td>
                          <button
                            type="button"
                            className={`chip chip-btn ${u.email_verified ? "st-valid" : "st-new"}`}
                            disabled={u.id === me.id || busy === `${u.id}:email_verified`}
                            onClick={() => toggle(u, "email_verified")}
                            aria-label={`Email de ${u.username} ${u.email_verified ? "vérifié" : "non vérifié"} : cliquer pour basculer`}
                          >
                            {u.email_verified ? "Vérifié" : "Non vérifié"}
                          </button>
                        </td>
                        <td>
                          {u.id === me.id ? (
                            <span className="muted small">Vous</span>
                          ) : (
                            <Button
                              size="sm"
                              variant={u.is_active ? "ghost" : "secondary"}
                              loading={busy === `${u.id}:is_active`}
                              onClick={() =>
                                u.is_active ? setSuspending(u) : toggle(u, "is_active")
                              }
                              aria-label={`${u.is_active ? "Suspendre" : "Réactiver"} ${u.username}`}
                            >
                              {u.is_active ? "Suspendre" : "Réactiver"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            ) : (
              <EmptyState
                icon={UsersIcon}
                title="Aucun utilisateur trouvé"
                action={
                  (q || role) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setText("");
                        update({ q: "", role: "" });
                      }}
                    >
                      Effacer les filtres
                    </Button>
                  )
                }
              />
            )}
          </div>
          <Pagination
            page={list.page}
            pages={list.pages}
            onChange={(p) => update({ page: p })}
            label="Pages d’utilisateurs"
          />
        </>
      )}
      <ConfirmDialog
        open={!!suspending}
        title={`Suspendre ${suspending?.username} ?`}
        confirmLabel="Suspendre"
        tone="danger"
        busy={!!busy}
        onConfirm={() => toggle(suspending, "is_active")}
        onClose={() => setSuspending(null)}
      >
        <p>
          Le compte ne pourra plus se connecter. Ses rapports et ses points sont conservés ; vous
          pourrez le réactiver à tout moment.
        </p>
      </ConfirmDialog>
    </>
  );
}
