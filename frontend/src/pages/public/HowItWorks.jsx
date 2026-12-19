import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Checklist, PointsScale } from "../../components/ui/Bounty";
import { StatusChip } from "../../components/ui/Chips";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const STEPS = [
  [
    "A",
    "Vérification du périmètre",
    "À la saisie de l’URL testée, Huntini vérifie qu’elle fait partie du périmètre. Le serveur refait le contrôle à l’envoi.",
  ],
  [
    "B",
    "Échanges suivis",
    "Chaque rapport a son fil de discussion entre l’étudiant et l’organisation, avec l’historique des statuts.",
  ],
  [
    "C",
    "Reconnaissance",
    "Points, badges et profil public : de quoi valoriser vos trouvailles sur un CV.",
  ],
];

export default function HowItWorks() {
  useDocumentTitle(
    "Comment ça marche",
    "Parcours d’un rapport, règles d’engagement et barème de points de Huntini.",
  );
  return (
    <main>
      <PageHero
        title="Comment ça marche"
        lead="Un parcours de rapport transparent, visible par l’étudiant et par l’organisation."
      />
      <section className="band">
        <div className="wrap stack-l">
          <div className="card stack">
            <h2>Parcours d’un rapport</h2>
            <ol className="workflow" aria-label="Statuts successifs d’un rapport">
              {["new", "review", "valid", "fixed"].map((s, i) => (
                <li key={s} className="row row-s">
                  {i > 0 && <ChevronRight size={16} className="wf-arrow" aria-hidden="true" />}
                  <StatusChip value={s} />
                </li>
              ))}
            </ol>
            <p className="muted small">
              Depuis « En analyse », l’organisation peut aussi classer le rapport en Refusé ou en
              Doublon. Les points sont attribués uniquement à l’état Validé. L’étudiant peut
              contester un refus ou un doublon : l’équipe Huntini arbitre.
            </p>
            <div className="row">
              <StatusChip value="refused" />
              <StatusChip value="duplicate" />
            </div>
          </div>
          <div className="grid g2">
            <div className="card" id="regles">
              <h2 className="mb-3">Règles d’engagement</h2>
              <Checklist
                items={[
                  "Tester uniquement le périmètre publié.",
                  "Se limiter à ses propres comptes de test.",
                  "Ne pas accéder aux données de tiers.",
                  "Garder la faille confidentielle jusqu’à sa correction.",
                ]}
              />
            </div>
            <div className="card">
              <h2 className="mb-3">Barème de points</h2>
              <PointsScale />
            </div>
          </div>
          <div className="grid g3">
            {STEPS.map(([n, title, text]) => (
              <div key={n} className="card">
                <div className="step-n" aria-hidden="true">
                  {n}
                </div>
                <h2 className="h3">{title}</h2>
                <p className="muted small mt-1">{text}</p>
              </div>
            ))}
          </div>
          <div className="row">
            <Link className="btn btn-primary" to="/inscription">
              Créer un compte
            </Link>
            <Link className="btn btn-secondary" to="/guides">
              Lire les guides pour débutants
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
