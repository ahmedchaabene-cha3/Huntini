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

const FILTERS = [
  ["", "Tous"],
  ["new", "Nouveaux"],
  ["review", "En analyse"],
  ["valid", "Validés"],
  ["fixed", "Corrigés"],
  ["refused", "Refusés"],
  ["duplicate", "Doublons"],
];
const DEFAULTS = { statut: "" };
const PAGE_SIZE = 10;

export default function MyReports() {
  useDocumentTitle("Mes rapports");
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
        title="Mes rapports"
        sub={data && plural(list.count, "rapport")}
        actions={
          <Link className="btn btn-primary" to="/programmes">
            Nouveau rapport
          </Link>
        }
      />
      <SegmentedFilter
        label="Filtrer par statut"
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
                title={statut ? "Aucun rapport avec ce statut" : "Aucun rapport pour l’instant"}
                action={
                  statut ? (
                    <Button variant="secondary" onClick={() => update({ statut: "" })}>
                      Voir tous les rapports
                    </Button>
                  ) : (
                    <Link className="btn btn-primary" to="/programmes">
                      Trouver un programme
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
            label="Pages de rapports"
          />
        </>
      )}
    </>
  );
}
