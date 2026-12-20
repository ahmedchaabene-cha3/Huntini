import { useSearchParams } from "react-router-dom";
import { Gavel } from "lucide-react";
import DisputesTable from "../../components/admin/DisputesTable";
import PendingRewards from "../../components/rewards/PendingRewards";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";
import { tr } from "../../i18n";

const FILTERS = [
  ["open", tr("Ouverts")],
  ["upheld", tr("Décision maintenue")],
  ["overturned", tr("Rapport rouvert")],
  ["all", tr("Tous")],
];

export default function Disputes() {
  useDocumentTitle(tr("Litiges"));
  const [params, setParams] = useSearchParams();
  const status = params.get("etat") || "open";
  const { data, loading, error, reload } = useAsync(() => adminApi.disputes(status), [status]);
  const rewards = useAsync(() => adminApi.rewards(), []);
  return (
    <>
      <PageHeader title={tr("Litiges")} />
      <PendingRewards
        title={tr("Récompenses contestées")}
        reports={rewards.data}
        basePath="/administration/recompenses"
      />
      <SegmentedFilter
        label={tr("Filtrer par état")}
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
            <EmptyState icon={Gavel} title={tr("Aucun litige dans cet état")} />
          )}
        </div>
      )}
    </>
  );
}
