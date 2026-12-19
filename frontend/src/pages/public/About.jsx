import { Link } from "react-router-dom";
import { Lightbulb, Scale, ShieldCheck } from "lucide-react";
import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const ITEMS = [
  [
    Lightbulb,
    "Notre constat",
    "Les étudiants manquent d’un cadre légal pour s’entraîner sur de vraies applications, et les petites structures n’ont pas le budget d’un audit.",
  ],
  [
    Scale,
    "Notre réponse",
    "Un bug bounty à échelle locale : périmètre défini, règles claires, validation des rapports et reconnaissance par les points.",
  ],
  [
    ShieldCheck,
    "Notre exigence",
    "Comptes vérifiés par email universitaire, programmes validés avant publication et plateforme elle-même sécurisée.",
  ],
];

export default function About() {
  useDocumentTitle(
    "À propos",
    "Huntini, projet universitaire qui rapproche les étudiants en cybersécurité et les organisations locales.",
  );
  return (
    <main>
      <PageHero
        title="À propos de Huntini"
        lead="Un projet universitaire pour rapprocher les étudiants en cybersécurité et les organisations locales."
      />
      <section className="band">
        <div className="wrap stack-l">
          <div className="grid g3">
            {ITEMS.map(([Icon, title, text]) => (
              <div key={title} className="card">
                <span className="stat">
                  <span className="ic-wrap">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </span>
                <h2 className="h3">{title}</h2>
                <p className="muted small mt-1">{text}</p>
              </div>
            ))}
          </div>
          <div className="card stack">
            <h2>L’équipe</h2>
            <p className="muted">
              Huntini est réalisé par Ahmed Chaabene et Youssef Feki dans le cadre du module Projet
              Web.
            </p>
          </div>
          <div className="row">
            <Link className="btn btn-primary" to="/comment-ca-marche">
              Comprendre le fonctionnement
            </Link>
            <Link className="btn btn-secondary" to="/contact">
              Nous contacter
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
