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

// Layout des espaces connectes, charge a la demande (routes/loaders.js) : un visiteur ne
// telecharge ni la barre laterale ni ses icones.

const SIDEBARS = {
  student: {
    title: "Espace étudiant",
    links: [
      ["/etudiant", "Tableau de bord", LayoutDashboard, true],
      ["/etudiant/rapports", "Mes rapports", FileText],
      ["/etudiant/badges", "Mes badges", Award],
      ["/etudiant/profil", "Mon profil", UserRound],
    ],
  },
  organization: {
    title: "Espace organisation",
    links: [
      ["/organisation", "Tableau de bord", LayoutDashboard, true],
      ["/organisation/programmes", "Mes programmes", Target],
      ["/organisation/rapports", "Rapports reçus", Inbox],
      ["/organisation/profil", "Profil de l’organisation", Building2],
    ],
  },
  admin: {
    title: "Administration",
    links: [
      ["/administration", "Tableau de bord", LayoutDashboard, true],
      ["/administration/programmes", "Programmes à valider", ClipboardCheck],
      ["/administration/litiges", "Litiges", Gavel],
      ["/administration/utilisateurs", "Utilisateurs", Users],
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
              Trouver un programme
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
