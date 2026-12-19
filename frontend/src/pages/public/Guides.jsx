import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

// Extension de l'objectif 1 : mini-guides de formation (contenu statique).
const GUIDES = [
  {
    title: "Rédiger un bon rapport",
    level: "Débutant",
    body: [
      "Un titre qui résume la faille en une phrase : « XSS stocké dans les commentaires d’événement ».",
      "Des étapes numérotées, reproductibles par quelqu’un qui ne connaît pas l’application.",
      "Une preuve minimale : une capture ou une requête, sans données personnelles de tiers.",
      "L’impact : ce qu’un attaquant pourrait réellement faire.",
    ],
  },
  {
    title: "Comprendre le périmètre",
    level: "Débutant",
    body: [
      "Seuls les domaines listés dans « Périmètre autorisé » peuvent être testés.",
      "Un sous-domaine n’est couvert que s’il est listé, ou si le programme indique *.domaine.",
      "Les méthodes interdites (déni de service, ingénierie sociale, scans massifs) s’appliquent même dans le périmètre.",
    ],
  },
  {
    title: "Les failles les plus fréquentes (OWASP Top 10)",
    level: "Intermédiaire",
    body: [
      "A01 Contrôle d’accès : changer un identifiant dans l’URL donne-t-il accès aux données d’un autre ?",
      "A03 Injection : les entrées sont-elles intégrées telles quelles dans une requête SQL ou une page ?",
      "A05 Mauvaise configuration : en-têtes de sécurité manquants, messages d’erreur trop détaillés.",
      "A07 Authentification : énumération de comptes, absence de limitation des tentatives.",
    ],
  },
];

export default function Guides() {
  useDocumentTitle(
    "Guides",
    "Trois fiches courtes pour débuter en bug bounty : rédiger un rapport, comprendre le périmètre, OWASP Top 10.",
  );
  const [open, setOpen] = useState(0);
  return (
    <main>
      <PageHero
        title="Guides pour débutants"
        tag="Extension"
        lead="Trois fiches courtes pour bien démarrer avant votre premier rapport."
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
            Prêt ? <Link to="/programmes">Choisissez un programme</Link> et lisez ses règles avant
            de commencer.
          </p>
        </div>
      </section>
    </main>
  );
}
