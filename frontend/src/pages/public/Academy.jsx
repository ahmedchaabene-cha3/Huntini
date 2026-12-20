import { Link } from "react-router-dom";
import {
  Bot,
  Bug,
  CircuitBoard,
  Construction,
  FileText,
  Globe,
  GraduationCap,
  KeyRound,
  Laptop,
  Lock,
  MonitorPlay,
  ScanSearch,
  Scale,
  Smartphone,
  Trophy,
} from "lucide-react";
import supcom from "../../assets/logos/supcom.webp";
import Hunter from "../../components/hunter/Hunter";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

// Page de presentation : aucun cours n'est encore en ligne. Titres et contenus prevus.
const COURSES = [
  [
    CircuitBoard,
    tr("Systèmes embarqués"),
    tr("Intermédiaire"),
    tr("Extraire un firmware, lire un port série."),
  ],
  [
    Bot,
    tr("Sécurité de l'IA"),
    tr("Intermédiaire"),
    tr("Injection de prompt, agents trop autonomes."),
  ],
  [
    Smartphone,
    tr("Applications mobiles"),
    tr("Débutant"),
    tr("Ouvrir un APK, observer le trafic."),
  ],
  [
    Scale,
    tr("Hacker en toute légalité"),
    tr("Débutant"),
    tr("Périmètre, autorisation, règles d’engagement."),
  ],
  [Globe, tr("Les bases du web"), tr("Débutant"), tr("Requêtes HTTP, cookies, sessions et API.")],
  [
    Bug,
    tr("Injections SQL et XSS"),
    tr("Intermédiaire"),
    tr("Les comprendre, les trouver, les corriger."),
  ],
  [KeyRound, tr("Contrôle d’accès"), tr("Intermédiaire"), tr("IDOR, rôles et authentification.")],
  [
    ScanSearch,
    tr("Méthode de recherche"),
    tr("Intermédiaire"),
    tr("Cartographier une cible sans la casser."),
  ],
  [
    FileText,
    tr("Un rapport qui convainc"),
    tr("Débutant"),
    tr("Étapes, preuve, impact : le bon réflexe."),
  ],
];

const PARTNERS = [
  [MonitorPlay, "Kahwa Learning", tr("Cours vidéo à suivre à son rythme")],
  [Laptop, "Tabouna Labs", tr("Machines d’entraînement en ligne")],
  [Trophy, "Mechmoum Skills", tr("Quiz et attestations")],
];

export default function Academy() {
  useDocumentTitle(
    tr("Apprendre avec Hunter"),
    tr(
      "Huntini Academy : les futurs cours de cybersécurité en ligne pour la communauté Huntini. En développement.",
    ),
  );
  return (
    <main>
      <div className="dev-tape">
        <p>
          <Construction size={18} aria-hidden="true" />
          {tr("En développement : les cours ne sont pas encore disponibles.")}
        </p>
      </div>
      <PageHero
        title={tr("Apprendre avec Hunter")}
        tag={tr("Bientôt")}
        lead={tr(
          "Huntini Academy : des cours en ligne pour apprendre à chasser les failles, du premier cookie au premier rapport validé.",
        )}
      />
      <section className="band">
        <div className="wrap split academy-intro">
          <div className="scope-demo">
            <div className="dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="term">
              $ huntini academy --start
              <br />
              <span className="dev-error">
                {tr("erreur 503 : le prof cherche encore ses lunettes")}
              </span>
              <br />
              {tr("$ hunter build cours")}
              <br />
              <span className="ok">
                {tr("en construction")}
                <span className="caret" aria-hidden="true" />
              </span>
            </div>
          </div>
          <div className="academy-hunter">
            <p className="bubble small">
              {tr(
                "Casque obligatoire, chantier en cours ! Je prépare les leçons, vous préparez le café.",
              )}
            </p>
            <Hunter size={170} follow hat />
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{tr("Les cours prévus")}</h2>
              <p className="muted small">{tr("Le programme peut encore changer.")}</p>
            </div>
            <Link className="btn btn-secondary" to="/guides">
              {tr("Lire les guides déjà disponibles")}
            </Link>
          </div>
          <ul className="grid g3 course-list">
            {COURSES.map(([Icon, title, level, text]) => (
              <li key={title} className="card course">
                <div className="row between">
                  <Icon size={22} aria-hidden="true" className="tone-teal" />
                  <span className="tag">{level}</span>
                </div>
                <h3 className="mt-3">{title}</h3>
                <p className="muted small mt-1">{text}</p>
                <p className="course-lock small">
                  <Lock size={14} aria-hidden="true" />
                  {tr("Bientôt")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid g2 gap-xl">
          <div className="card stack sponsor">
            <div className="row between">
              <h2 className="h3">{tr("Sponsor pédagogique")}</h2>
              <span className="tag tag-ext">{tr("Prévu")}</span>
            </div>
            <img src={supcom} alt="SUP’COM" width="193" height="80" />
            <p className="small">
              {tr(
                "SUP’COM, l’École supérieure des communications de Tunis, est le sponsor pédagogique envisagé pour les cours en ligne.",
              )}
            </p>
          </div>
          <div className="card stack">
            <h2 className="h3">{tr("Partenaires e-learning")}</h2>
            <ul className="stack">
              {PARTNERS.map(([Icon, name, role]) => (
                <li key={name} className="row">
                  <Icon size={22} aria-hidden="true" className="tone-teal" />
                  <span>
                    <strong>{name}</strong>
                    <span className="muted small partner-role">{role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>
                <GraduationCap size={24} aria-hidden="true" className="icon-inline" />{" "}
                {tr("Pas envie d’attendre ?")}
              </h2>
              <p>{tr("Les guides sont prêts, et les programmes aussi.")}</p>
            </div>
            <Link className="btn btn-primary btn-lg" to="/programmes">
              {tr("Voir les programmes")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
