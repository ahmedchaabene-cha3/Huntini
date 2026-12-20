import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

// Extension de l'objectif 1 : mini-guides de formation (contenu statique).
const GUIDES = [
  {
    title: tr("Rédiger un bon rapport"),
    level: tr("Débutant"),
    body: [
      tr(
        "Un titre qui résume la faille en une phrase : « XSS stocké dans les commentaires d’événement ».",
      ),
      tr("Des étapes numérotées, reproductibles par quelqu’un qui ne connaît pas l’application."),
      tr("Une preuve minimale : une capture ou une requête, sans données personnelles de tiers."),
      tr("L’impact : ce qu’un attaquant pourrait réellement faire."),
    ],
  },
  {
    title: tr("Comprendre le périmètre"),
    level: tr("Débutant"),
    body: [
      tr("Seuls les domaines listés dans « Périmètre autorisé » peuvent être testés."),
      tr("Un sous-domaine n’est couvert que s’il est listé, ou si le programme indique *.domaine."),
      tr(
        "Les méthodes interdites (déni de service, ingénierie sociale, scans massifs) s’appliquent même dans le périmètre.",
      ),
    ],
  },
  {
    title: tr("Les failles les plus fréquentes (OWASP Top 10)"),
    level: tr("Intermédiaire"),
    body: [
      tr(
        "A01 Contrôle d’accès : changer un identifiant dans l’URL donne-t-il accès aux données d’un autre ?",
      ),
      tr(
        "A03 Injection : les entrées sont-elles intégrées telles quelles dans une requête SQL ou une page ?",
      ),
      tr(
        "A05 Mauvaise configuration : en-têtes de sécurité manquants, messages d’erreur trop détaillés.",
      ),
      tr("A07 Authentification : énumération de comptes, absence de limitation des tentatives."),
    ],
  },
];

export default function Guides() {
  useDocumentTitle(
    "Guides",
    tr(
      "Trois fiches courtes pour débuter en bug bounty : rédiger un rapport, comprendre le périmètre, OWASP Top 10.",
    ),
  );
  const [open, setOpen] = useState(0);
  return (
    <main>
      <PageHero
        title={tr("Guides pour débutants")}
        tag="Extension"
        lead={tr("Trois fiches courtes pour bien démarrer avant votre premier rapport.")}
      />
      <section className="band">
        <div className="wrap stack narrow">
          {GUIDES.map((g, i) => (
            <div key={g.title} className="card tight">
              <h2 className="h3">
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={open === i}
                  aria-controls={`guide-${i}`}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  <span>
                    {g.title} <span className="tag ml-2">{g.level}</span>
                  </span>
                  <ChevronDown size={20} aria-hidden="true" className="chevron" />
                </button>
              </h2>
              {open === i && (
                <ul id={`guide-${i}`} className="prose page-enter mt-3">
                  {g.body.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          <p className="muted small">
            {tr("Prêt ?")} <Link to="/programmes">{tr("Choisissez un programme")}</Link>{" "}
            {tr("et lisez ses règles avant de commencer.")}
          </p>
        </div>
      </section>
    </main>
  );
}
