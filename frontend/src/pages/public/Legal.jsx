import { PageHero } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export default function Legal() {
  useDocumentTitle(
    "Mentions légales",
    "Mentions légales, données collectées, cookies et divulgation responsable sur Huntini.",
  );
  return (
    <main>
      <PageHero title="Mentions légales et confidentialité" />
      <section className="band white">
        <div className="wrap prose">
          <h2>Éditeur</h2>
          <p>
            Huntini est un projet universitaire réalisé par Ahmed Chaabene et Youssef Feki (module
            Projet Web, année 2025/2026).
          </p>
          <h2>Données collectées</h2>
          <ul>
            <li>
              Compte : pseudo public, adresse email, rôle, mot de passe (stocké haché par Django,
              jamais en clair).
            </li>
            <li>
              Rapports : contenu, preuves téléversées et échanges, visibles uniquement par l’auteur,
              l’organisation concernée et l’équipe Huntini.
            </li>
            <li>
              Profil public : pseudo, points, type et gravité des failles validées. Le détail
              technique n’est jamais publié.
            </li>
          </ul>
          <h2>Cookies</h2>
          <p>
            Deux cookies techniques seulement : la session (HttpOnly) et le jeton CSRF. Aucun cookie
            publicitaire ni de mesure d’audience.
          </p>
          <h2>Divulgation responsable</h2>
          <p>
            Une faille ne doit jamais être divulguée avant sa correction. Une faille de Huntini
            elle-même se signale par la page Contact.
          </p>
        </div>
      </section>
    </main>
  );
}
