import { Inbox } from "lucide-react";
import ReportsTable from "../../components/reports/ReportsTable";
import Button from "../../components/ui/Button";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { orgApi } from "../../services/endpoints";
import { plural } from "../../utils/format";
import { asPage } from "../../utils/pagination";

const FILTERS = [
  ["", "Tous"],
  ["open", "À traiter"],
  ["valid", "À corriger"],
  ["fixed", "Corrigés"],
  ["refused", "Refusés"],
  ["duplicate", "Doublons"],
];
const DEFAULTS = { statut: "" };
const PAGE_SIZE = 10;

export default function OrgReports() {
  useDocumentTitle("Rapports reçus");
  const [{ statut, page }, update] = useUrlFilters(DEFAULTS);
  const { data, loading, error, reload } = useAsync(
    () => orgApi.reports({ status: statut, page, page_size: PAGE_SIZE }),
    [statut, page],
    { revalidateOnFocus: true },
  );
  const list = asPage(data);

  return (
    <>
      <PageHeader title="Rapports reçus" sub={data && plural(list.count, "rapport")} />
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
              <ReportsTable reports={list.results} mode="org" basePath="/organisation/rapports" />
            ) : (
              <EmptyState
                icon={Inbox}
                title="Aucun rapport ici"
                action={
                  statut && (
                    <Button variant="secondary" onClick={() => update({ statut: "" })}>
                      Voir tous les rapports
                    </Button>
                  )
                }
              >
                {statut
                  ? "Aucun rapport avec ce statut."
                  : "Les rapports des étudiants apparaîtront ici."}
              </EmptyState>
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
