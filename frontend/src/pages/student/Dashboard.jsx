import { Link } from "react-router-dom";
import { FileSearch, Medal, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import LeaderboardTable from "../../components/leaderboard/LeaderboardTable";
import ReportsTable from "../../components/reports/ReportsTable";
import { EmptyState, ErrorState, SkeletonStats, SkeletonTable } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { studentApi } from "../../services/endpoints";
import { ordinal, plural } from "../../utils/format";

export default function StudentDashboard() {
  useDocumentTitle("Tableau de bord");
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => studentApi.dashboard(), [], {
    revalidateOnFocus: true,
  });

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.username}`}
        sub={
          data &&
          (data.open_count
            ? `${plural(data.open_count, "rapport")} en cours de traitement.`
            : "Aucun rapport en attente.")
        }
        actions={
          <Link className="btn btn-primary" to="/programmes">
            Trouver un programme
          </Link>
        }
      />

      {!user.email_verified && (
        <Notice tone="warn" icon={Sparkles}>
          Dernière étape : vérifiez votre adresse universitaire pour soumettre vos rapports.{" "}
          <Link to="/inscription/verification">Renvoyer le lien</Link>
        </Notice>
      )}

      {loading ? (
        <>
          <SkeletonStats />
          <SkeletonTable />
        </>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid g3 stats">
            <StatCard value={data.summary.points} label="points" icon={Medal} accent />
            <StatCard
              value={ordinal(data.summary.rank)}
              label={
                data.summary.rank
                  ? `au classement sur ${data.summary.ranked_total}`
                  : "pas encore classé"
              }
              icon={Trophy}
              to="/classement"
            />
            <StatCard
              value={data.summary.validated}
              label={data.summary.validated > 1 ? "failles validées" : "faille validée"}
              icon={ShieldCheck}
              to="/etudiant/badges"
            />
          </div>
          <div className="split">
            <div className="card flush">
              <div className="card-head">
                <h2>Mes rapports récents</h2>
                <Link className="small" to="/etudiant/rapports">
                  Tout voir
                </Link>
              </div>
              {data.recent.length ? (
                <ReportsTable reports={data.recent} basePath="/etudiant/rapports" compact />
              ) : (
                <EmptyState
                  icon={FileSearch}
                  titleAs="h3"
                  title="Aucun rapport pour l’instant"
                  action={
                    <Link className="btn btn-primary" to="/programmes">
                      Parcourir les programmes
                    </Link>
                  }
                >
                  Choisissez un programme, lisez son périmètre, puis signalez votre première faille.
                </EmptyState>
              )}
            </div>
            <div className="card flush">
              <div className="card-head">
                <h2>Classement</h2>
                <Link className="small" to="/classement">
                  Tout voir
                </Link>
              </div>
              {data.leaderboard.length ? (
                <LeaderboardTable rows={data.leaderboard} me={user.username} compact />
              ) : (
                <EmptyState icon={Trophy} titleAs="h3" title="Classement vide">
                  La première faille validée ouvrira le classement.
                </EmptyState>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
