import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Award,
  Building2,
  ClipboardCheck,
  FileText,
  Gavel,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Target,
  UserRound,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ROLE_HOME } from "../../utils/roles";
import { PageLoader } from "../ui/PageLoader";
import { tr } from "../../i18n";

// Layout des espaces connectes, charge a la demande (routes/loaders.js) : un visiteur ne
// telecharge ni la barre laterale ni ses icones.

const SIDEBARS = {
  student: {
    title: tr("Espace étudiant"),
    links: [
      ["/etudiant", tr("Tableau de bord"), LayoutDashboard, true],
      ["/etudiant/rapports", tr("Mes rapports"), FileText],
      ["/etudiant/badges", tr("Mes badges"), Award],
      ["/etudiant/profil", tr("Mon profil"), UserRound],
    ],
  },
  organization: {
    title: tr("Espace organisation"),
    links: [
      ["/organisation", tr("Tableau de bord"), LayoutDashboard, true],
      ["/organisation/programmes", tr("Mes programmes"), Target],
      ["/organisation/rapports", tr("Rapports reçus"), Inbox],
      ["/organisation/profil", tr("Profil de l’organisation"), Building2],
    ],
  },
  admin: {
    title: "Administration",
    links: [
      ["/administration", tr("Tableau de bord"), LayoutDashboard, true],
      ["/administration/programmes", tr("Programmes à valider"), ClipboardCheck],
      ["/administration/litiges", tr("Litiges"), Gavel],
      ["/administration/utilisateurs", tr("Utilisateurs"), Users],
    ],
  },
};

/** Espace connecte : barre laterale du role + contenu. Redirige si le role ne correspond pas. */
export default function AppLayout({ role }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location }} />;
  if (user.role !== role) return <Navigate to={ROLE_HOME[user.role]} replace />;
  const side = SIDEBARS[role];
  return (
    <main className="wrap app">
      <nav className="sidebar" aria-label={side.title}>
        <div className="role" aria-hidden="true">
          {side.title}
        </div>
        {side.links.map(([to, label, Icon, end]) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
        {role === "student" && (
          <>
            <div className="sep" role="presentation" />
            <NavLink to="/programmes">
              <ListChecks size={18} aria-hidden="true" />
              {tr("Trouver un programme")}
            </NavLink>
          </>
        )}
      </nav>
      <div className="stack-l page-enter" key={location.pathname}>
        <Outlet />
      </div>
    </main>
  );
}
