import { Link } from "react-router-dom";
import { ClipboardCheck, Gavel, Target, Users } from "lucide-react";
import DisputesTable from "../../components/admin/DisputesTable";
import ProgramsReviewTable from "../../components/admin/ProgramsReviewTable";
import { EmptyState, ErrorState, SkeletonStats, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminApi } from "../../services/endpoints";
import { tr } from "../../i18n";

export default function AdminDashboard() {
  useDocumentTitle("Administration");
  const { data, loading, error, reload } = useAsync(() => adminApi.dashboard(), [], {
    revalidateOnFocus: true,
  });
  const s = data?.stats;
  return (
    <>
      <PageHeader title="Administration" />
      {loading ? (
        <>
          <SkeletonStats n={4} />
          <SkeletonTable />
        </>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid g4">
            <StatCard
              value={s.pending_programs}
              label={tr("programmes à valider")}
              icon={ClipboardCheck}
              accent={s.pending_programs > 0}
              to="/administration/programmes"
            />
            <StatCard
              value={s.open_disputes}
              label={s.open_disputes > 1 ? tr("litiges ouverts") : tr("litige ouvert")}
              icon={Gavel}
              to="/administration/litiges"
            />
            <StatCard
              value={s.published_programs}
              label={tr("programmes publiés")}
              icon={Target}
              to="/administration/programmes?etat=published"
            />
            <StatCard
              value={s.users}
              label={tr("comptes actifs")}
              icon={Users}
              to="/administration/utilisateurs"
            />
          </div>
          <div className="card flush">
            <div className="card-head">
              <h2>{tr("Programmes à valider")}</h2>
              <Link className="small" to="/administration/programmes">
                {tr("Tout voir")}
              </Link>
            </div>
            {data.pending.length ? (
              <ProgramsReviewTable programs={data.pending} />
            ) : (
              <EmptyState icon={ClipboardCheck} titleAs="h3" title={tr("Rien à valider")} />
            )}
          </div>
          <div className="card flush">
            <div className="card-head">
              <h2>{tr("Litiges")}</h2>
              <Link className="small" to="/administration/litiges">
                {tr("Tout voir")}
              </Link>
            </div>
            {data.disputes.length ? (
              <DisputesTable disputes={data.disputes} />
            ) : (
              <EmptyState icon={Gavel} titleAs="h3" title={tr("Aucun litige ouvert")} />
            )}
          </div>
        </>
      )}
    </>
  );
}
