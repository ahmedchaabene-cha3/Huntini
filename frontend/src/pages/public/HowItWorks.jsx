import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import HunterSays from "../../components/hunter/HunterSays";
import { RewardTitle } from "../../components/rewards/RewardIcon";
import { Checklist, PointsScale } from "../../components/ui/Bounty";
import { StatusChip } from "../../components/ui/Chips";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

const STEPS = [
  [
    "A",
    tr("Vérification du périmètre"),
    tr(
      "À la saisie de l’URL testée, Huntini vérifie qu’elle fait partie du périmètre. Le serveur refait le contrôle à l’envoi.",
    ),
  ],
  [
    "B",
    tr("Échanges suivis"),
    tr(
      "Chaque rapport a son fil de discussion entre l’étudiant et l’organisation, avec l’historique des statuts.",
    ),
  ],
  [
    "C",
    tr("Reconnaissance"),
    tr("Points, badges et profil public : de quoi valoriser vos trouvailles sur un CV."),
  ],
];

const REWARDS = [
  [
    "money",
    tr(
      "De 200 à 2 000 DT, selon la gravité de la faille et le type d’organisation. Versée directement par l’organisation.",
    ),
  ],
  ["gift", tr("Un objet ou une invitation, décrits par l’organisation.")],
  ["certificate", tr("Un document signé, utile pour un CV ou un stage.")],
  ["none", tr("Des points pour le classement et les badges, sans autre récompense.")],
];

const AIRLOCK = [
  tr(
    "L’organisation dépose sur Huntini une version de test ou un accès limité, sans clé ni donnée de production.",
  ),
  tr("L’équipe Huntini vérifie le contenu et l’autorisation signée avant publication."),
  tr(
    "L’étudiant vérifié accepte la confidentialité, puis récupère le contenu et teste sur sa propre machine.",
  ),
  tr(
    "Seul le rapport revient vers l’organisation. Elle voit qui a ouvert le sas et peut retirer un accès.",
  ),
];

export default function HowItWorks() {
  useDocumentTitle(
    tr("Comment ça marche"),
    tr("Parcours d’un rapport, règles d’engagement et barème de points de Huntini."),
  );
  return (
    <main>
      <PageHero
        title={tr("Comment ça marche")}
        lead={tr(
          "Un parcours de rapport transparent, visible par l’étudiant et par l’organisation.",
        )}
      />
      <section className="band">
        <div className="wrap stack-l">
          <HunterSays>
            {tr(
              "Moi, c’est Hunter. Je résume : lisez le périmètre, trouvez la faille, prouvez-la. Et si vous hésitez sur une cible, n’y touchez pas !",
            )}
          </HunterSays>
          <div className="card stack">
            <h2>{tr("Parcours d’un rapport")}</h2>
            <ol className="workflow" aria-label={tr("Statuts successifs d’un rapport")}>
              {["new", "review", "valid", "fixed"].map((s, i) => (
                <li key={s} className="row row-s">
                  {i > 0 && <ChevronRight size={16} className="wf-arrow" aria-hidden="true" />}
                  <StatusChip value={s} />
                </li>
              ))}
            </ol>
            <p className="muted small">
              {tr(
                "Depuis « En analyse », l’organisation peut aussi classer le rapport en Refusé ou en Doublon. Les points sont attribués uniquement à l’état Validé. L’étudiant peut contester un refus ou un doublon : l’équipe Huntini arbitre.",
              )}
            </p>
            <div className="row">
              <StatusChip value="refused" />
              <StatusChip value="duplicate" />
            </div>
          </div>
          <div className="grid g2">
            <div className="card" id="regles">
              <h2 className="mb-3">{tr("Règles d’engagement")}</h2>
              <Checklist
                items={[
                  tr("Tester uniquement le périmètre publié."),
                  tr("Se limiter à ses propres comptes de test."),
                  tr("Ne pas accéder aux données de tiers."),
                  tr("Garder la faille confidentielle jusqu’à sa correction."),
                ]}
              />
            </div>
            <div className="card">
              <h2 className="mb-3">{tr("Barème de points")}</h2>
              <PointsScale />
            </div>
          </div>
          <div className="card stack" id="recompenses">
            <h2>{tr("Récompenses")}</h2>
            <p>
              {tr(
                "Les points sont toujours attribués. En plus, chaque organisation choisit d’offrir ou non une récompense, affichée sur la page du programme avant tout test.",
              )}
            </p>
            <div className="grid g2">
              {REWARDS.map(([type, text]) => (
                <div key={type} className="stack-s">
                  <RewardTitle type={type} />
                  <p className="muted small">{text}</p>
                </div>
              ))}
            </div>
            <Checklist
              items={[
                tr("Le montant retenu est celui affiché le jour où vous envoyez le rapport."),
                tr(
                  "À la validation, la récompense passe « À verser ». L’organisation la remet directement à l’étudiant.",
                ),
                tr("L’organisation la déclare versée, puis l’étudiant confirme l’avoir reçue."),
                tr(
                  "Sans versement après 14 jours, l’étudiant peut le signaler : l’équipe Huntini arbitre.",
                ),
              ]}
            />
            <p className="muted small">
              {tr(
                "Un rapport refusé ou en doublon ne donne droit à aucune récompense. Huntini suit les versements mais ne gère pas l’argent et ne peut pas payer à la place d’une organisation.",
              )}
            </p>
          </div>
          <div className="card stack" id="sas">
            <h2>{tr("Objets connectés et IA : le sas")}</h2>
            <p>
              {tr(
                "Un firmware ou un agent IA ne se teste pas comme un site web. Le contenu circule dans un seul sens, par Huntini : l’organisation n’ouvre jamais son réseau.",
              )}
            </p>
            <Checklist items={AIRLOCK} />
            <p className="muted small">
              {tr(
                "Un fichier remis peut toujours être copié : l’organisation ne dépose que ce qu’elle accepte de montrer.",
              )}
            </p>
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
              {tr("Créer un compte")}
            </Link>
            <Link className="btn btn-secondary" to="/guides">
              {tr("Lire les guides pour débutants")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
