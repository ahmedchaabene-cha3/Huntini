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
import { tr } from "../../i18n";

const ROLES = [
  ["", tr("Tous")],
  ["student", tr("Étudiants")],
  ["organization", tr("Organisations")],
  ["admin", tr("Administrateurs")],
];
const DEFAULTS = { q: "", role: "" };

export default function Users() {
  useDocumentTitle(tr("Utilisateurs"));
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
            ? tr("{0} réactivé.", u.username)
            : tr("{0} suspendu : il ne peut plus se connecter.", u.username)
          : tr(
              "Email de {0} {1}.",
              u.username,
              updated.email_verified ? tr("vérifié") : tr("non vérifié"),
            ),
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
      <PageHeader title={tr("Utilisateurs")} sub={data && plural(list.count, "compte")} />
      <div className="toolbar">
        <SearchField
          label={tr("Rechercher un utilisateur")}
          placeholder={tr("Pseudo, email, nom")}
          value={text}
          onChange={setText}
        />
        <SegmentedFilter
          label={tr("Filtrer par rôle")}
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
              <TableScroll label={tr("Utilisateurs")}>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{tr("Compte")}</th>
                      <th scope="col" className="hide-s">
                        {tr("Rôle")}
                      </th>
                      <th scope="col" className="hide-s">
                        {tr("Inscrit le")}
                      </th>
                      <th scope="col">Email</th>
                      <th scope="col">{tr("État")}</th>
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
                            aria-label={tr(
                              "Email de {0} {1} : cliquer pour basculer",
                              u.username,
                              u.email_verified ? tr("vérifié") : tr("non vérifié"),
                            )}
                          >
                            {u.email_verified ? tr("Vérifié") : tr("Non vérifié")}
                          </button>
                        </td>
                        <td>
                          {u.id === me.id ? (
                            <span className="muted small">{tr("Vous")}</span>
                          ) : (
                            <Button
                              size="sm"
                              variant={u.is_active ? "ghost" : "secondary"}
                              loading={busy === `${u.id}:is_active`}
                              onClick={() =>
                                u.is_active ? setSuspending(u) : toggle(u, "is_active")
                              }
                              aria-label={`${u.is_active ? tr("Suspendre") : tr("Réactiver")} ${u.username}`}
                            >
                              {u.is_active ? tr("Suspendre") : tr("Réactiver")}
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
                title={tr("Aucun utilisateur trouvé")}
                action={
                  (q || role) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setText("");
                        update({ q: "", role: "" });
                      }}
                    >
                      {tr("Effacer les filtres")}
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
            label={tr("Pages d’utilisateurs")}
          />
        </>
      )}
      <ConfirmDialog
        open={!!suspending}
        title={tr("Suspendre {0} ?", suspending?.username)}
        confirmLabel={tr("Suspendre")}
        tone="danger"
        busy={!!busy}
        onConfirm={() => toggle(suspending, "is_active")}
        onClose={() => setSuspending(null)}
      >
        <p>
          {tr(
            "Le compte ne pourra plus se connecter. Ses rapports et ses points sont conservés ; vous pourrez le réactiver à tout moment.",
          )}
        </p>
      </ConfirmDialog>
    </>
  );
}
