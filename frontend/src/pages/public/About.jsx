import { Link } from "react-router-dom";
import Hunter from "../../components/hunter/Hunter";
import HunterAvatar from "../../components/hunter/HunterAvatar";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";
import { ORGANIZATION_AVATARS, STUDENT_AVATARS } from "../../utils/constants";

const SIGNALS = [
  [
    "confused",
    tr("Silence radio"),
    tr(
      "Au début, je ne captais rien. Les étudiants n’avaient pas de cadre légal pour s’entraîner, et les petites structures pas de budget pour un audit.",
    ),
  ],
  [
    "happy",
    tr("Premier signal"),
    tr(
      "Alors on a branché tout le monde sur la même fréquence : un périmètre défini, des règles claires, et des points quand une faille est validée.",
    ),
  ],
  [
    "party",
    tr("Réception parfaite"),
    tr(
      "Aujourd’hui, chaque compte étudiant est vérifié, chaque programme est relu avant publication, et on chasse aussi sur les objets connectés et l’IA.",
    ),
  ],
];

const SHEET = [
  [tr("Espèce"), tr("Antenne en fil de fer")],
  [tr("Métier"), tr("Capter les failles avant les autres")],
  [tr("Régime"), tr("Cookies, de session uniquement")],
  [tr("Phobie"), tr("Les tests hors périmètre")],
  [tr("Ancêtre"), tr("Un trombone très serviable")],
  [tr("Devise"), tr("Pas de permission, pas de chasse.")],
];

const CREW = [
  ["detective", "Ahmed Chaabene"],
  ["hoodie", "Youssef Feki"],
];

export default function About() {
  useDocumentTitle(
    tr("À propos"),
    tr(
      "Huntini, projet universitaire qui rapproche les étudiants en cybersécurité et les organisations locales.",
    ),
  );
  return (
    <main>
      <section className="hero about-hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">{tr("À propos de Huntini")}</div>
            <h1>
              {tr("Une antenne, deux étudiants,")} <em>{tr("zéro faille hors périmètre.")}</em>
            </h1>
            <p className="lead">
              {tr(
                "Huntini est un projet universitaire qui rapproche les étudiants en cybersécurité et les organisations locales. Hunter vous raconte la suite.",
              )}
            </p>
          </div>
          <div className="about-hunter">
            <p className="bubble small">
              {tr("Installez-vous, je règle mon antenne et je vous raconte tout.")}
            </p>
            <Hunter size={230} follow />
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap">
          <h2>{tr("Mon histoire, en trois signaux")}</h2>
          <ol className="grid g3 signals">
            {SIGNALS.map(([mood, title, text]) => (
              <li key={mood}>
                <Hunter mood={mood} size={120} />
                <h3>{title}</h3>
                <p className="muted small">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid g2 gap-xl">
          <div className="card stack">
            <h2>{tr("Ma fiche technique")}</h2>
            <dl className="hunter-sheet">
              {SHEET.map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card stack">
            <h2>{tr("Les humains derrière l’antenne")}</h2>
            <ul className="crew">
              {CREW.map(([code, name]) => (
                <li key={name}>
                  <span className="pic">
                    <HunterAvatar code={code} />
                  </span>
                  <strong>{name}</strong>
                </li>
              ))}
            </ul>
            <p className="muted">
              {tr(
                "Ils ont construit Huntini dans le cadre du module Projet Web, encadré par Dr. Maroua Nouioua à SUP’COM.",
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="band white">
        <div className="wrap stack-l">
          <div>
            <h2>{tr("Ma famille est nombreuse")}</h2>
            <p className="muted">
              {tr(
                "Les cousins ronds représentent les utilisateurs, les cousins carrés les organisations. Choisissez le vôtre dans votre profil.",
              )}
            </p>
          </div>
          <div className="family" aria-hidden="true">
            {[...STUDENT_AVATARS, ...ORGANIZATION_AVATARS].map(([code], i) => (
              <span key={code} className={`pic${i >= STUDENT_AVATARS.length ? " org" : ""}`}>
                <HunterAvatar code={code} />
              </span>
            ))}
          </div>
          <div className="cta-band">
            <div>
              <h2>{tr("Vous captez ?")}</h2>
              <p>{tr("Le premier programme est à un clic. La permission est déjà accordée.")}</p>
            </div>
            <div className="row">
              <Link className="btn btn-primary btn-lg" to="/programmes">
                {tr("Voir les programmes")}
              </Link>
              <Link className="btn btn-secondary btn-lg" to="/contact">
                {tr("Nous contacter")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
