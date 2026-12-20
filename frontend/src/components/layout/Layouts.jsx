import { Suspense, useEffect, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePrefetchOnIntent } from "../../routes/prefetch";
import { ROLE_HOME } from "../../utils/roles";
import { PageLoader } from "../ui/PageLoader";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import { tr } from "../../i18n";

/** Remonte en haut de page et deplace le focus sur le contenu a chaque navigation
 *  (les lecteurs d'ecran annoncent ainsi la nouvelle page). */
function RouteFocus() {
  const { pathname, hash } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById("contenu")?.focus({ preventScroll: true });
  }, [pathname, hash]);
  return null;
}

/** Racine du routeur : affiche un indicateur pendant le chargement d'une page (React.lazy). */
export function RootLayout() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  );
}

export function SiteLayout() {
  usePrefetchOnIntent();
  return (
    <>
      <a className="skip-link" href="#contenu">
        {tr("Aller au contenu")}
      </a>
      <RouteFocus />
      <SiteHeader />
      <div id="contenu" tabIndex={-1} className="page-body">
        <Outlet />
      </div>
      <SiteFooter />
    </>
  );
}

/** Pages reservees aux visiteurs non connectes (connexion, inscription).
 *  signup : apres l'inscription, un compte non verifie passe d'abord par la page de verification. */
export function GuestOnly({ signup = false, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (user && signup && !user.email_verified)
    return <Navigate to="/inscription/verification" replace />;
  if (user) return <Navigate to={location.state?.from?.pathname || ROLE_HOME[user.role]} replace />;
  return children;
}
