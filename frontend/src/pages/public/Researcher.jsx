import { useParams } from "react-router-dom";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import BadgeList from "../../components/badges/BadgeList";
import { Avatar, SeverityChip } from "../../components/ui/Chips";
import { EmptyState, ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { PageHero } from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import TableScroll from "../../components/ui/TableScroll";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { publicApi } from "../../services/endpoints";
import { formatDate, ordinal } from "../../utils/format";

export default function Researcher() {
  const { username } = useParams();
  const { data, loading, error, reload } = useAsync(
    () => publicApi.researcher(username),
    [username],
  );
  useDocumentTitle(
    data ? data.username : "Profil",
    data
      ? `Profil public de ${data.username} sur Huntini : ${data.summary.points} points, ${data.summary.validated} faille(s) validée(s).`
      : undefined,
  );

  if (loading)
    return (
      <main>
        <SkeletonDetail hero />
      </main>
    );
  if (error) {
    return (
      <main className="wrap band">
        <h1 className="sr-only">Profil de chercheur</h1>
        <ErrorState error={error} onRetry={reload} />
      </main>
    );
  }
  const s = data.summary;

  return (
    <main>
      <PageHero crumbs={[{ to: "/classement", label: "Classement" }, { label: data.username }]}>
        <div className="row profile-head mt-3">
          <Avatar initials={data.initials} size="lg" />
          <div className="grow">
            <h1>{data.username}</h1>
            <div className="muted row row-s">
              <span>Étudiant·e en cybersécurité</span>
              {data.verified && (
                <span className="row row-s">
                  <BadgeCheck size={16} aria-hidden="true" className="tone-teal" />
                  compte universitaire vérifié
                </span>
              )}
              <span>· membre depuis {formatDate(data.date_joined)}</span>
            </div>
            {data.bio && <p className="mt-2 max-prose">{data.bio}</p>}
          </div>
        </div>
      </PageHero>
      <section className="band">
        <div className="wrap stack-l">
          <div className="grid g3 stats">
            <StatCard value={s.points} label="points" accent />
            <StatCard value={ordinal(s.rank)} label="au classement" />
            <StatCard
              value={s.validated}
              label={s.validated > 1 ? "failles validées" : "faille validée"}
            />
          </div>
          <div className="split">
            <div className="card flush">
              <div className="card-head stack-s">
                <h2>Failles validées</h2>
                <p className="muted small">
                  Le détail technique reste privé : seuls le type et la gravité sont publics.
                </p>
              </div>
              {data.validated.length ? (
                <TableScroll label="Failles validées">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Type</th>
                        <th scope="col">Gravité</th>
                        <th scope="col" className="hide-s">
                          Date
                        </th>
                        <th scope="col" className="num">
                          Points
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.validated.map((v, i) => (
                        <tr key={i}>
                          <td>
                            {v.type}
                            {v.fixed && <span className="tag ml-2">Corrigée</span>}
                          </td>
                          <td>
                            <SeverityChip value={v.severity} />
                          </td>
                          <td className="hide-s muted">{formatDate(v.date)}</td>
                          <td className="num pts-pos">+{v.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              ) : (
                <EmptyState icon={ShieldCheck} titleAs="h3" title="Pas encore de faille validée" />
              )}
            </div>
            <div className="card stack">
              <h2 className="h3">Badges</h2>
              <BadgeList badges={data.badges} />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
