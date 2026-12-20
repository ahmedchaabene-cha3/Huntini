import { useParams } from "react-router-dom";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import BadgeList from "../../components/badges/BadgeList";
import { Avatar, SeverityChip } from "../../components/ui/Chips";
import { EmptyState, ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { PageHero } from "../../components/ui/PageHeader";
import ProfileLinks from "../../components/ui/ProfileLinks";
import StatCard from "../../components/ui/StatCard";
import TableScroll from "../../components/ui/TableScroll";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { publicApi } from "../../services/endpoints";
import { formatDate, ordinal } from "../../utils/format";
import { tr } from "../../i18n";

export default function Researcher() {
  const { username } = useParams();
  const { data, loading, error, reload } = useAsync(
    () => publicApi.researcher(username),
    [username],
  );
  useDocumentTitle(
    data ? data.username : tr("Profil"),
    data
      ? tr(
          "Profil public de {0} sur Huntini : {1} points, {2} faille(s) validée(s).",
          data.username,
          data.summary.points,
          data.summary.validated,
        )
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
        <h1 className="sr-only">{tr("Profil de chercheur")}</h1>
        <ErrorState error={error} onRetry={reload} />
      </main>
    );
  }
  const s = data.summary;
  const studies = [data.field_of_study, tr(data.study_level || ""), data.university]
    .filter(Boolean)
    .join(" · ");

  return (
    <main>
      <PageHero crumbs={[{ to: "/classement", label: tr("Classement") }, { label: data.username }]}>
        <div className="row profile-head mt-3">
          <Avatar avatar={data.avatar} initials={data.initials} size="lg" />
          <div className="grow">
            <h1>{data.username}</h1>
            {data.real_name && <p>{data.real_name}</p>}
            <div className="muted row row-s">
              <span>{tr("Étudiant·e en cybersécurité")}</span>
              {data.verified && (
                <span className="row row-s">
                  <BadgeCheck size={16} aria-hidden="true" className="tone-teal" />
                  {tr("compte universitaire vérifié")}
                </span>
              )}
              <span>
                {tr("· membre depuis")} {formatDate(data.date_joined)}
              </span>
            </div>
            {studies && <p className="mt-2">{studies}</p>}
            {data.bio && <p className="mt-2 max-prose">{data.bio}</p>}
            {data.skills.length > 0 && (
              <div className="row row-s mt-2">
                <span className="sr-only">{tr("Compétences :")}</span>
                {data.skills.map((skill) => (
                  <span key={skill} className="tag">
                    {tr(skill)}
                  </span>
                ))}
              </div>
            )}
            <ProfileLinks
              className="mt-3"
              links={[
                ["Portfolio", data.website],
                ["GitHub", data.github],
                ["LinkedIn", data.linkedin],
              ]}
            />
          </div>
        </div>
      </PageHero>
      <section className="band">
        <div className="wrap stack-l">
          <div className="grid g3 stats">
            <StatCard value={s.points} label="points" accent />
            <StatCard value={ordinal(s.rank)} label={tr("au classement")} />
            <StatCard
              value={s.validated}
              label={s.validated > 1 ? tr("failles validées") : tr("faille validée")}
            />
          </div>
          <div className="split">
            <div className="card flush">
              <div className="card-head stack-s">
                <h2>{tr("Failles validées")}</h2>
                <p className="muted small">
                  {tr(
                    "Le détail technique reste privé : seuls le type et la gravité sont publics.",
                  )}
                </p>
              </div>
              {data.validated.length ? (
                <TableScroll label={tr("Failles validées")}>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Type</th>
                        <th scope="col">{tr("Gravité")}</th>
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
                            {tr(v.type)}
                            {v.fixed && <span className="tag ml-2">{tr("Corrigée")}</span>}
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
                <EmptyState
                  icon={ShieldCheck}
                  titleAs="h3"
                  title={tr("Pas encore de faille validée")}
                />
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
