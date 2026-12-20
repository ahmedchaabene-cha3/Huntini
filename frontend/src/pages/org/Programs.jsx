import { Link } from "react-router-dom";
import { BarChart3, Target } from "lucide-react";
import { ProgramStatusChip } from "../../components/ui/Chips";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import TableScroll from "../../components/ui/TableScroll";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { orgApi } from "../../services/endpoints";
import { tr } from "../../i18n";

export default function OrgPrograms() {
  useDocumentTitle(tr("Mes programmes"));
  const { data, loading, error, reload } = useAsync(() => orgApi.programs(), []);
  const newLink = (
    <Link className="btn btn-primary" to="/organisation/programmes/nouveau">
      {tr("Nouveau programme")}
    </Link>
  );
  return (
    <>
      <PageHeader title={tr("Mes programmes")} actions={newLink} />
      {loading ? (
        <SkeletonTable />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Target}
            title={tr("Aucun programme")}
            action={
              <Link className="btn btn-primary" to="/organisation/programmes/nouveau">
                {tr("Créer un programme")}
              </Link>
            }
          >
            {tr(
              "Décrivez votre application et son périmètre : l’équipe Huntini le valide avant publication.",
            )}
          </EmptyState>
        </div>
      ) : (
        <div className="card flush">
          <TableScroll label={tr("Mes programmes")}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{tr("Programme")}</th>
                  <th scope="col">{tr("État")}</th>
                  <th scope="col" className="num">
                    {tr("Rapports")}
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/organisation/programmes/${p.id}`}>{p.name}</Link>
                      <div className="muted mono hide-s">{p.primary_domain}</div>
                    </td>
                    <td>
                      <ProgramStatusChip value={p.status} />
                    </td>
                    <td className="num">{p.report_count}</td>
                    <td className="num">
                      {p.status === "published" ? (
                        <Link
                          className="btn btn-ghost btn-sm"
                          to={`/organisation/programmes/${p.id}/stats`}
                          aria-label={tr("Statistiques de {0}", p.name)}
                        >
                          <BarChart3 size={14} aria-hidden="true" />
                          {tr("Statistiques")}
                        </Link>
                      ) : (
                        <Link
                          className="btn btn-ghost btn-sm"
                          to={`/organisation/programmes/${p.id}`}
                          aria-label={tr("Modifier {0}", p.name)}
                        >
                          {tr("Modifier")}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
      )}
    </>
  );
}
