import { Link } from "react-router-dom";
import { Crosshair, Trophy } from "lucide-react";
import LeaderboardTable from "../../components/leaderboard/LeaderboardTable";
import { PointsCompact } from "../../components/ui/Bounty";
import Button from "../../components/ui/Button";
import { EmptyState, ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHero } from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { publicApi } from "../../services/endpoints";
import { asPage } from "../../utils/pagination";

const DEFAULTS = {};

export default function Leaderboard() {
  useDocumentTitle(
    "Classement",
    "Classement des chercheurs Huntini : points obtenus pour les failles validées par les organisations.",
  );
  const { user } = useAuth();
  const [{ page }, update] = useUrlFilters(DEFAULTS);
  const { data, loading, error, reload } = useAsync(() => publicApi.leaderboard({ page }), [page]);
  const list = asPage(data);

  function goTo(p) {
    update({ page: p });
    window.scrollTo({ top: 0 });
  }

  return (
    <main>
      <PageHero
        title="Classement"
        lead="Les points ne sont attribués qu’après validation d’une faille par l’organisation."
      />
      <section className="band">
        <div className="wrap split">
          {loading && !data ? (
            <SkeletonTable rows={8} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : (
            <div className="stack">
              <div className={`card flush${loading ? " is-reloading" : ""}`} aria-busy={loading}>
                <h2 className="sr-only">Chercheurs classés</h2>
                {list.results.length ? (
                  <LeaderboardTable rows={list.results} me={data.me} />
                ) : (
                  <EmptyState icon={Trophy} titleAs="h3" title="Le classement est vide">
                    La première faille validée ouvrira le classement.
                  </EmptyState>
                )}
              </div>
              <Pagination
                page={list.page}
                pages={list.pages}
                onChange={goTo}
                label="Pages du classement"
              />
            </div>
          )}
          <aside className="card stack sticky-side" aria-label="Barème">
            <h2 className="h3">Barème</h2>
            <PointsCompact />
            {data?.my_page && data.my_page !== list.page && (
              <Button variant="secondary" block icon={Crosshair} onClick={() => goTo(data.my_page)}>
                Voir ma position
              </Button>
            )}
            <Link className="btn btn-primary btn-block" to="/programmes">
              Trouver un programme
            </Link>
            {!user && (
              <p className="muted small">
                Vous n’apparaissez pas encore ? <Link to="/inscription">Créez un compte</Link> avec
                votre adresse universitaire.
              </p>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
