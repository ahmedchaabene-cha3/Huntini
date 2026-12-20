import { Link } from "react-router-dom";
import { FileSearch } from "lucide-react";
import ReportsTable from "../../components/reports/ReportsTable";
import Button from "../../components/ui/Button";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { studentApi } from "../../services/endpoints";
import { plural } from "../../utils/format";
import { asPage } from "../../utils/pagination";
import { tr } from "../../i18n";

const FILTERS = [
  ["", tr("Tous")],
  ["new", tr("Nouveaux")],
  ["review", tr("En analyse")],
  ["valid", tr("Validés")],
  ["fixed", tr("Corrigés")],
  ["refused", tr("Refusés")],
  ["duplicate", tr("Doublons")],
];
const DEFAULTS = { statut: "" };
const PAGE_SIZE = 10;

export default function MyReports() {
  useDocumentTitle(tr("Mes rapports"));
  const [{ statut, page }, update] = useUrlFilters(DEFAULTS);
  const { data, loading, error, reload } = useAsync(
    () => studentApi.reports({ status: statut, page, page_size: PAGE_SIZE }),
    [statut, page],
    { revalidateOnFocus: true },
  );
  const list = asPage(data);

  return (
    <>
      <PageHeader
        title={tr("Mes rapports")}
        sub={data && plural(list.count, "rapport")}
        actions={
          <Link className="btn btn-primary" to="/programmes">
            {tr("Nouveau rapport")}
          </Link>
        }
      />
      <SegmentedFilter
        label={tr("Filtrer par statut")}
        options={FILTERS}
        value={statut}
        onChange={(v) => update({ statut: v })}
      />
      {loading && !data ? (
        <SkeletonTable rows={6} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className={`card flush${loading ? " is-reloading" : ""}`} aria-busy={loading}>
            {list.results.length ? (
              <ReportsTable reports={list.results} basePath="/etudiant/rapports" />
            ) : (
              <EmptyState
                icon={FileSearch}
                title={
                  statut ? tr("Aucun rapport avec ce statut") : tr("Aucun rapport pour l’instant")
                }
                action={
                  statut ? (
                    <Button variant="secondary" onClick={() => update({ statut: "" })}>
                      {tr("Voir tous les rapports")}
                    </Button>
                  ) : (
                    <Link className="btn btn-primary" to="/programmes">
                      {tr("Trouver un programme")}
                    </Link>
                  )
                }
              />
            )}
          </div>
          <Pagination
            page={list.page}
            pages={list.pages}
            onChange={(p) => update({ page: p })}
            label={tr("Pages de rapports")}
          />
        </>
      )}
    </>
  );
}
