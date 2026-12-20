import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, Target } from "lucide-react";
import HunterHero from "../../components/hunter/HunterHero";
import ProgramCard from "../../components/programs/ProgramCard";
import { PointsScale } from "../../components/ui/Bounty";
import { EmptyState, ErrorState, SkeletonCards } from "../../components/ui/Feedback";
import LogoBar from "../../components/ui/LogoBar";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { publicApi } from "../../services/endpoints";
import { ROLE_HOME } from "../../utils/constants";
import KindTag from "../../components/programs/KindTag";
import { KINDS } from "../../utils/constants";
import { tr } from "../../i18n";

// Clin d'oeil : « sudo » demande la permission, que le perimetre du programme accorde.
const COMMAND = tr("sudo huntini maintenant");

/** Demo du hero : la commande se tape, puis le rapport progresse jusqu'a la validation. */
function ScopeDemo() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [typed, setTyped] = useState(reduced ? COMMAND.length : 0);
  const [stage, setStage] = useState(reduced ? 3 : 0);

  useEffect(() => {
    if (reduced) return undefined;
    if (typed < COMMAND.length) {
      const t = setTimeout(() => setTyped((n) => n + 1), 38);
      return () => clearTimeout(t);
    }
    if (stage < 3) {
      const t = setTimeout(() => setStage((s) => s + 1), stage === 0 ? 350 : 700);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [typed, stage, reduced]);

  const steps = [
    ["st-new", tr("Nouveau")],
    ["st-review", tr("En analyse")],
    ["st-valid", tr("Validé")],
  ];
  return (
    <div
      className="scope-demo"
      role="img"
      aria-label={tr(
        "Exemple : la permission est accordée car la cible est dans le périmètre, la faille signalée est validée et rapporte 50 points.",
      )}
    >
      <div className="dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="term" aria-hidden="true">
        $ {COMMAND.slice(0, typed)}
        {typed < COMMAND.length && <span className="caret" />}
        {stage >= 1 && (
          <>
            <br />
            <span className="ok fade-in">
              <Check size={14} /> {tr("permission accordée : c’est dans le périmètre")}
            </span>
          </>
        )}
      </div>
      <div className="sep" />
      <div className="row between" aria-hidden="true">
        <span>{tr("Faille signalée")}</span>
        <span className="chip sev-high">{tr("Élevée")}</span>
      </div>
      <div className="row row-s mt-3" aria-hidden="true">
        {steps.map(([cls, label], i) => (
          <span key={label} className={`row row-s demo-step${stage >= i + 1 ? " on" : ""}`}>
            {i > 0 && <ChevronRight size={14} className="demo-arrow" />}
            <span className={`chip ${cls}`}>{label}</span>
          </span>
        ))}
      </div>
      <div className="sep" />
      <div className="row between" aria-hidden="true">
        <span>{tr("Points attribués à la validation")}</span>
        <span className={`pts demo-step${stage >= 3 ? " on" : ""}`}>+50 pts</span>
      </div>
    </div>
  );
}

const STEPS = [
  [
    "1",
    tr("L’organisation publie"),
    tr(
      "Elle définit le périmètre, les exclusions et les règles. L’équipe Huntini valide le programme avant sa publication.",
    ),
  ],
  [
    "2",
    tr("L’étudiant signale"),
    tr(
      "Il teste dans le périmètre autorisé et soumet un rapport avec les étapes de reproduction et une preuve.",
    ),
  ],
  [
    "3",
    tr("La faille est qualifiée"),
    tr(
      "L’organisation attribue la gravité. Les points sont crédités à la validation, puis la correction est suivie.",
    ),
  ],
];

export default function Home() {
  useDocumentTitle(
    null,
    tr(
      "Huntini : le bug bounty universitaire. Un cadre légal pour apprendre la cybersécurité sur de vraies applications d’organisations locales.",
    ),
  );
  const { user } = useAuth();
  const programs = useAsync(() => publicApi.programs({ order: "reports" }), []);
  const stats = useAsync(() => publicApi.stats(), []);
  const s = stats.data;
  const partners = [
    ...new Map((programs.data || []).map((p) => [p.org.username, p.org.name])).values(),
  ].slice(0, 4);

  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">{tr("Bug bounty universitaire")}</div>
            <h1>
              {tr("Apprenez à chasser les failles sur de vraies applications,")}{" "}
              <em>{tr("en toute légalité.")}</em>
            </h1>
            <p className="lead">
              {tr(
                "Les organisations locales publient un périmètre et des règles. Les étudiants signalent les failles avec une preuve, gagnent des points et construisent leur portfolio.",
              )}
            </p>
            <div className="row row-s hero-kinds">
              {KINDS.map((k) => (
                <KindTag key={k.value} kind={k.value} />
              ))}
            </div>
            <div className="row hero-actions">
              <Link className="btn btn-primary btn-lg" to="/programmes">
                {tr("Je cherche des failles")}
              </Link>
              <Link
                className="btn btn-secondary btn-lg"
                to={user ? ROLE_HOME[user.role] : "/inscription?role=organization"}
              >
                {tr("Je publie un programme")}
              </Link>
            </div>
            <dl className="hero-stats">
              {[
                ["programs", tr("programmes ouverts")],
                ["validated", tr("failles validées")],
                ["researchers", tr("chercheurs classés")],
              ].map(([k, l]) => (
                <div key={k}>
                  <dt className="l">{l}</dt>
                  <dd className="v">{s ? s[k] : "–"}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <HunterHero />
            <ScopeDemo />
          </div>
        </div>
      </section>

      <LogoBar />

      <section className="band white">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{tr("Programmes ouverts")}</h2>
              <p className="muted small">{tr("Les plus actifs du moment.")}</p>
            </div>
            <Link to="/programmes" className="btn btn-secondary">
              {tr("Voir tous les programmes")} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {programs.loading ? (
            <SkeletonCards />
          ) : programs.error ? (
            <ErrorState error={programs.error} onRetry={programs.reload} titleAs="h3" />
          ) : programs.data.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Target}
                titleAs="h3"
                title={tr("Aucun programme ouvert pour l’instant")}
              >
                {tr("Les premiers programmes sont en cours de validation par l’équipe Huntini.")}
              </EmptyState>
            </div>
          ) : (
            <div className="grid g3">
              {programs.data.slice(0, 3).map((p) => (
                <ProgramCard key={p.id} program={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="band alt">
        <div className="wrap">
          <div className="section-head">
            <h2>{tr("Comment ça marche")}</h2>
            <Link to="/comment-ca-marche" className="btn btn-secondary">
              {tr("Lire les règles")} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ol className="grid g3">
            {STEPS.map(([n, title, text]) => (
              <li key={n} className="card">
                <div className="step-n" aria-hidden="true">
                  {n}
                </div>
                <h3>{title}</h3>
                <p className="muted small mt-1">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band white">
        <div className="wrap grid g2 gap-xl">
          <div>
            <h2 className="mb-4">{tr("Barème de points")}</h2>
            <PointsScale />
          </div>
          <div>
            <h2 className="mb-4">{tr("Organisations partenaires")}</h2>
            {partners.length ? (
              <ul className="grid g2">
                {partners.map((name) => (
                  <li key={name} className="partner">
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">
                {programs.loading ? tr("Chargement…") : tr("Les partenaires apparaîtront ici.")}
              </p>
            )}
          </div>
        </div>
      </section>

      {!user && (
        <section className="band white pt-0">
          <div className="wrap">
            <div className="cta-band">
              <div>
                <h2>{tr("Prêt à trouver votre première faille ?")}</h2>
                <p>{tr("Inscription gratuite avec votre adresse universitaire.")}</p>
              </div>
              <Link className="btn btn-primary btn-lg" to="/inscription">
                {tr("Créer mon compte")}
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
