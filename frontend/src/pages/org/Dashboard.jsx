import { Link } from "react-router-dom";
import { Clock, Inbox, PartyPopper, Target, Wrench } from "lucide-react";
import PendingRewards from "../../components/rewards/PendingRewards";
import ReportsTable from "../../components/reports/ReportsTable";
import { ProgramStatusChip } from "../../components/ui/Chips";
import { EmptyState, ErrorState, SkeletonStats, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { orgApi } from "../../services/endpoints";
import { formatDays } from "../../utils/format";
import { tr } from "../../i18n";

export default function OrgDashboard() {
  useDocumentTitle(tr("Tableau de bord"));
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => orgApi.dashboard(), [], {
    revalidateOnFocus: true,
  });
  const s = data?.stats;

  return (
    <>
      <PageHeader
        title={user.public_name}
        actions={
          <Link className="btn btn-primary" to="/organisation/programmes/nouveau">
            {tr("Nouveau programme")}
          </Link>
        }
      />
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
              value={s.to_process}
              label={s.to_process > 1 ? tr("rapports à traiter") : tr("rapport à traiter")}
              icon={Inbox}
              accent={s.to_process > 0}
              to="/organisation/rapports?statut=open"
            />
            <StatCard
              value={s.to_fix}
              label={s.to_fix > 1 ? tr("failles à corriger") : tr("faille à corriger")}
              icon={Wrench}
              to="/organisation/rapports?statut=valid"
            />
            <StatCard
              value={s.published}
              label={s.published > 1 ? tr("programmes publiés") : tr("programme publié")}
              icon={Target}
              to="/organisation/programmes"
            />
            <StatCard
              value={formatDays(s.avg_delay_days)}
              label={tr("délai moyen de traitement")}
              icon={Clock}
            />
          </div>
          <PendingRewards reports={data.rewards} basePath="/organisation/rapports" />
          <div className="card flush">
            <div className="card-head">
              <h2>{tr("File de rapports")}</h2>
              <Link className="small" to="/organisation/rapports">
                {tr("Tout voir")}
              </Link>
            </div>
            {data.queue.length ? (
              <ReportsTable reports={data.queue} mode="org" basePath="/organisation/rapports" />
            ) : (
              <EmptyState icon={PartyPopper} titleAs="h3" title={tr("File vide")}>
                {tr("Aucun rapport en attente : tout est traité.")}
              </EmptyState>
            )}
          </div>
          <div className="card stack">
            <div className="row between">
              <h2>{tr("Mes programmes")}</h2>
              <Link className="small" to="/organisation/programmes">
                {tr("Tout voir")}
              </Link>
            </div>
            {data.programs.length ? (
              <ul className="stack">
                {data.programs.map((p) => (
                  <li key={p.id} className="row between">
                    <div>
                      <Link to={`/organisation/programmes/${p.id}`} className="link-strong">
                        {p.name}
                      </Link>
                      <div className="mono small muted">{p.primary_domain}</div>
                    </div>
                    <ProgramStatusChip value={p.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Target}
                titleAs="h3"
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
            )}
          </div>
        </>
      )}
    </>
  );
}
