import { Link, useParams } from "react-router-dom";
import { Info, Send } from "lucide-react";
import AirlockCard from "../../components/airlock/AirlockCard";
import KindTag from "../../components/programs/KindTag";
import RewardOffer from "../../components/rewards/RewardOffer";
import { Checklist, PointsCompact, ScopeList } from "../../components/ui/Bounty";
import { Avatar, ProgramStatusChip } from "../../components/ui/Chips";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { PageHero } from "../../components/ui/PageHeader";
import ProfileLinks from "../../components/ui/ProfileLinks";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { publicApi } from "../../services/endpoints";
import { formatDate } from "../../utils/format";
import { tr } from "../../i18n";

/** Bouton d'action adapte a l'etat du visiteur (UX : pas de bouton qui mene a une impasse). */
function SubmitAction({ program, user }) {
  if (program.status !== "published") return null;
  if (!user) {
    return (
      <Link
        className="btn btn-primary btn-lg"
        to="/connexion"
        state={{ from: { pathname: `/programmes/${program.slug}/rapport` } }}
      >
        <Send size={18} aria-hidden="true" />
        {tr("Se connecter pour soumettre")}
      </Link>
    );
  }
  if (user.role !== "student") return null;
  return (
    <Link className="btn btn-primary btn-lg" to={`/programmes/${program.slug}/rapport`}>
      <Send size={18} aria-hidden="true" />
      {tr("Soumettre un rapport")}
    </Link>
  );
}

/** Encadre « A propos de l'organisation », absent si elle n'a rien renseigne. */
function OrgCard({ org }) {
  const facts = [tr(org.type || ""), org.city].filter(Boolean).join(" · ");
  if (!facts && !org.bio && !org.website && !org.linkedin && !org.contact_email) return null;
  return (
    <div className="card stack">
      <h2 className="h3">{tr("À propos de l’organisation")}</h2>
      <div>
        <strong>{org.name}</strong>
        {facts && <p className="muted small">{facts}</p>}
      </div>
      {org.bio && <p className="small">{org.bio}</p>}
      <ProfileLinks
        links={[
          [tr("Site web"), org.website],
          ["LinkedIn", org.linkedin],
        ]}
        email={org.contact_email}
      />
    </div>
  );
}

export default function ProgramDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useAsync(() => publicApi.program(slug), [slug]);
  useDocumentTitle(
    p?.name || tr("Programme"),
    p ? `${p.name} (${p.org.name}) : ${p.description}` : undefined,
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
        <h1 className="sr-only">{tr("Programme")}</h1>
        <ErrorState error={error} onRetry={reload} />
      </main>
    );
  }

  return (
    <main>
      <PageHero crumbs={[{ to: "/programmes", label: tr("Programmes") }, { label: p.name }]}>
        <div className="row between program-head mt-3">
          <div>
            <h1>{p.name}</h1>
            <div className="org-line mt-2">
              <Avatar avatar={p.org.avatar} initials={p.org.initials} org />
              {p.org.name} · <KindTag kind={p.kind} />
              {p.published_at && (
                <span>
                  {tr("· publié le")} {formatDate(p.published_at)}
                </span>
              )}
              {p.status !== "published" && <ProgramStatusChip value={p.status} />}
            </div>
            <p className="muted mt-3 max-prose">{p.description}</p>
          </div>
          <SubmitAction program={p} user={user} />
        </div>
      </PageHero>
      <section className="band">
        <div className="wrap split">
          <div className="stack-l">
            <div className="card stack">
              <h2>{tr("Périmètre autorisé")}</h2>
              <p className="muted small">{tr("Seules ces cibles peuvent être testées.")}</p>
              <ScopeList items={p.scope_in} />
            </div>
            <AirlockCard program={p} />
            <div className="card stack">
              <h2>{tr("Hors périmètre")}</h2>
              <p className="muted small">
                {tr("Tout test sur ces cibles ou avec ces méthodes entraîne le rejet du rapport.")}
              </p>
              {p.scope_out.length > 0 && <ScopeList items={p.scope_out} out />}
              {p.forbidden.length > 0 && <Checklist items={p.forbidden} negative />}
            </div>
            <div className="card stack">
              <h2>{tr("Règles d’engagement")}</h2>
              <Checklist items={p.rules} />
            </div>
          </div>
          <aside className="stack-l sticky-side" aria-label={tr("Barème et activité")}>
            <div className="card stack">
              <h2 className="h3">{tr("Barème")}</h2>
              <PointsCompact />
            </div>
            <div className="card stack">
              <h2 className="h3">{tr("Récompense")}</h2>
              <RewardOffer reward={p.reward} />
            </div>
            <div className="card">
              <h2 className="h3">{tr("Activité")}</h2>
              <div className="grid g2 mt-3">
                <div className="stat">
                  <div className="v">{p.report_count}</div>
                  <div className="l">{tr("rapports reçus")}</div>
                </div>
                <div className="stat">
                  <div className="v">{p.validated_count}</div>
                  <div className="l">
                    {p.validated_count > 1 ? tr("failles validées") : tr("faille validée")}
                  </div>
                </div>
              </div>
            </div>
            <OrgCard org={p.org} />
            {user?.role === "student" && !user.email_verified && (
              <Notice tone="warn" icon={Info}>
                {tr("Vérifiez votre adresse universitaire pour pouvoir soumettre.")}{" "}
                <Link to="/inscription/verification">{tr("Renvoyer le lien")}</Link>
              </Notice>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
