import { useSearchParams } from "react-router-dom";
import { Gavel } from "lucide-react";
import DisputesTable from "../../components/admin/DisputesTable";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";

const FILTERS = [
  ["open", "Ouverts"],
  ["upheld", "Décision maintenue"],
  ["overturned", "Rapport rouvert"],
  ["all", "Tous"],
];

export default function Disputes() {
  useDocumentTitle("Litiges");
  const [params, setParams] = useSearchParams();
  const status = params.get("etat") || "open";
  const { data, loading, error, reload } = useAsync(() => adminApi.disputes(status), [status]);
  return (
    <>
      <PageHeader title="Litiges" />
      <SegmentedFilter
        label="Filtrer par état"
        options={FILTERS}
        value={status}
        onChange={(v) => setParams(v === "open" ? {} : { etat: v }, { replace: true })}
      />
      {loading && !data ? (
        <SkeletonTable />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <div className={`card flush${loading ? " is-reloading" : ""}`} aria-busy={loading}>
          {data.length ? (
            <DisputesTable disputes={data} />
          ) : (
            <EmptyState icon={Gavel} title="Aucun litige dans cet état" />
          )}
        </div>
      )}
    </>
  );
}
