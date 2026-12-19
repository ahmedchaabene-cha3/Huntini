import { useSearchParams } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";
import ProgramsReviewTable from "../../components/admin/ProgramsReviewTable";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";

const FILTERS = [
  ["pending", "À valider"],
  ["published", "Publiés"],
  ["changes_requested", "Correction demandée"],
  ["all", "Tous"],
];

export default function AdminPrograms() {
  useDocumentTitle("Programmes à valider");
  const [params, setParams] = useSearchParams();
  const status = params.get("etat") || "pending";
  const { data, loading, error, reload } = useAsync(() => adminApi.programs(status), [status]);
  return (
    <>
      <PageHeader title="Programmes" />
      <SegmentedFilter
        label="Filtrer par état"
        options={FILTERS}
        value={status}
        onChange={(v) => setParams(v === "pending" ? {} : { etat: v }, { replace: true })}
      />
      {loading && !data ? (
        <SkeletonTable />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <div className={`card flush${loading ? " is-reloading" : ""}`} aria-busy={loading}>
          {data.length ? (
            <ProgramsReviewTable programs={data} showStatus={status !== "pending"} />
          ) : (
            <EmptyState icon={ClipboardCheck} title="Aucun programme dans cet état" />
          )}
        </div>
      )}
    </>
  );
}
