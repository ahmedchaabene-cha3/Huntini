import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

export default function Legal() {
  useDocumentTitle(
    tr("Mentions légales"),
    tr("Mentions légales, données collectées, cookies et divulgation responsable sur Huntini."),
  );
  return (
    <main>
      <PageHero title={tr("Mentions légales et confidentialité")} />
      <section className="band white">
        <div className="wrap prose">
          <h2>{tr("Éditeur")}</h2>
          <p>
            {tr(
              "Huntini est un projet universitaire réalisé par Ahmed Chaabene et Youssef Feki (module Projet Web, année 2025/2026).",
            )}
          </p>
          <h2>{tr("Données collectées")}</h2>
          <ul>
            <li>
              {tr(
                "Compte : pseudo public, adresse email, rôle, mot de passe (stocké haché par Django, jamais en clair).",
              )}
            </li>
            <li>
              {tr(
                "Rapports : contenu, preuves téléversées et échanges, visibles uniquement par l’auteur, l’organisation concernée et l’équipe Huntini.",
              )}
            </li>
            <li>
              {tr(
                "Profil public : pseudo, points, type et gravité des failles validées. Le détail technique n’est jamais publié.",
              )}
            </li>
          </ul>
          <h2>{tr("Écoles et partenaires affichés")}</h2>
          <p>
            {tr(
              "Les logos affichés sur l’accueil appartiennent à leurs établissements. Ils indiquent les écoles dont les étudiants peuvent s’inscrire, sans partenariat officiel.",
            )}
          </p>
          <h2>Cookies</h2>
          <p>
            {tr(
              "Deux cookies techniques seulement : la session (HttpOnly) et le jeton CSRF. Aucun cookie publicitaire ni de mesure d’audience.",
            )}
          </p>
          <h2>{tr("Divulgation responsable")}</h2>
          <p>
            {tr(
              "Une faille ne doit jamais être divulguée avant sa correction. Une faille de Huntini elle-même se signale par la page Contact.",
            )}
          </p>
        </div>
      </section>
    </main>
  );
}
