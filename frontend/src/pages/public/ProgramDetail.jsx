import { Link, useParams } from "react-router-dom";
import { Info, Send } from "lucide-react";
import { Checklist, PointsCompact, ScopeList } from "../../components/ui/Bounty";
import { Avatar, ProgramStatusChip } from "../../components/ui/Chips";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import Notice from "../../components/ui/Notice";
import { PageHero } from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { publicApi } from "../../services/endpoints";
import { formatDate } from "../../utils/format";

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
        Se connecter pour soumettre
      </Link>
    );
  }
  if (user.role !== "student") return null;
  return (
    <Link className="btn btn-primary btn-lg" to={`/programmes/${program.slug}/rapport`}>
      <Send size={18} aria-hidden="true" />
      Soumettre un rapport
    </Link>
  );
}

export default function ProgramDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useAsync(() => publicApi.program(slug), [slug]);
  useDocumentTitle(
    p?.name || "Programme",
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
        <h1 className="sr-only">Programme</h1>
        <ErrorState error={error} onRetry={reload} />
      </main>
    );
  }

  return (
    <main>
      <PageHero crumbs={[{ to: "/programmes", label: "Programmes" }, { label: p.name }]}>
        <div className="row between program-head mt-3">
          <div>
            <h1>{p.name}</h1>
            <div className="org-line mt-2">
              <Avatar initials={p.org.initials} org />
              {p.org.name} · <span className="tag">{p.kind_label}</span>
              {p.published_at && <span>· publié le {formatDate(p.published_at)}</span>}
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
              <h2>Périmètre autorisé</h2>
              <p className="muted small">Seuls ces domaines peuvent être testés.</p>
              <ScopeList items={p.scope_in} />
            </div>
            <div className="card stack">
              <h2>Hors périmètre</h2>
              <p className="muted small">
                Tout test sur ces cibles ou avec ces méthodes entraîne le rejet du rapport.
              </p>
              {p.scope_out.length > 0 && <ScopeList items={p.scope_out} out />}
              {p.forbidden.length > 0 && <Checklist items={p.forbidden} negative />}
            </div>
            <div className="card stack">
              <h2>Règles d’engagement</h2>
              <Checklist items={p.rules} />
            </div>
          </div>
          <aside className="stack-l sticky-side" aria-label="Barème et activité">
            <div className="card stack">
              <h2 className="h3">Barème</h2>
              <PointsCompact />
            </div>
            <div className="card">
              <h2 className="h3">Activité</h2>
              <div className="grid g2 mt-3">
                <div className="stat">
                  <div className="v">{p.report_count}</div>
                  <div className="l">rapports reçus</div>
                </div>
                <div className="stat">
                  <div className="v">{p.validated_count}</div>
                  <div className="l">
                    {p.validated_count > 1 ? "failles validées" : "faille validée"}
                  </div>
                </div>
              </div>
            </div>
            {user?.role === "student" && !user.email_verified && (
              <Notice tone="warn" icon={Info}>
                Vérifiez votre adresse universitaire pour pouvoir soumettre.{" "}
                <Link to="/inscription/verification">Renvoyer le lien</Link>
              </Notice>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
