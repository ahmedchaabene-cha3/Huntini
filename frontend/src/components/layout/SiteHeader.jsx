import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, Search, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ROLE_HOME, ROLE_LABEL } from "../../utils/roles";
import Logo from "../ui/Logo";

const NAV = [
  ["/programmes", "Programmes"],
  ["/classement", "Classement"],
  ["/comment-ca-marche", "Comment ça marche"],
  ["/a-propos", "À propos"],
];

export default function SiteHeader() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const urlQ = params.get("q") || "";
  const [q, setQ] = useState(urlQ);
  const searchRef = useRef(null);
  const userRef = useRef(null);
  const userButtonRef = useRef(null);
  const burgerRef = useRef(null);

  // Sur la page Programmes, le champ suit la recherche de l'URL (ex. filtres effaces).
  useEffect(() => {
    if (location.pathname === "/programmes") setQ(urlQ);
  }, [location.pathname, urlQ]);

  // Ferme les menus a chaque navigation.
  useEffect(() => {
    setMenuOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Raccourci "/" pour la recherche ; Echap ferme les menus et rend le focus a leur bouton.
  useEffect(() => {
    function onKey(e) {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") {
        setUserOpen((open) => {
          if (open) userButtonRef.current?.focus();
          return false;
        });
        setMenuOpen((open) => {
          if (open) burgerRef.current?.focus();
          return false;
        });
      }
    }
    function onClick(e) {
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  function onSearch(e) {
    e.preventDefault();
    navigate(`/programmes${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  }

  async function onLogout() {
    await logout();
    toast.success("Vous êtes déconnecté.");
    navigate("/");
  }

  return (
    <header className={`site-head${scrolled ? " scrolled" : ""}`}>
      <div className="wrap">
        <Logo />
        <button
          ref={burgerRef}
          className="btn btn-ghost btn-icon burger"
          type="button"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <div className="head-actions">
          {user ? (
            <div className="user-menu" ref={userRef}>
              {/* Bouton depliant (motif « disclosure ») : une simple liste de liens, sans role
                  menu ARIA qui imposerait une navigation aux fleches. */}
              <button
                ref={userButtonRef}
                type="button"
                className="user-pill"
                aria-expanded={userOpen}
                aria-controls="user-dropdown"
                onClick={() => setUserOpen((o) => !o)}
              >
                <span
                  className={`avatar${user.role === "organization" ? " org" : ""}`}
                  aria-hidden="true"
                >
                  {user.initials}
                </span>
                <span className="pill-label">Mon espace</span>
              </button>
              {userOpen && (
                <div className="dropdown" id="user-dropdown">
                  <div className="who">
                    <div className="small link-strong">{user.public_name}</div>
                    <div className="micro muted">
                      {ROLE_LABEL[user.role]} · {user.email}
                    </div>
                  </div>
                  <Link to={ROLE_HOME[user.role]}>
                    <LayoutDashboard size={16} aria-hidden="true" />
                    Tableau de bord
                  </Link>
                  {user.role === "student" && (
                    <Link to={`/chercheurs/${user.username}`}>
                      <User size={16} aria-hidden="true" />
                      Profil public
                    </Link>
                  )}
                  <button type="button" className="danger" onClick={onLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/connexion" state={{ from: location }}>
                Connexion
              </Link>
              <Link className="btn btn-primary" to="/inscription">
                S’inscrire
              </Link>
            </>
          )}
        </div>
        <form className="search" role="search" onSubmit={onSearch}>
          <Search className="ic" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            placeholder="Rechercher un programme"
            aria-label="Rechercher un programme"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <kbd className="hide-s" aria-hidden="true">
            /
          </kbd>
        </form>
        <nav
          id="main-menu"
          className={`menu${menuOpen ? " open" : ""}`}
          aria-label="Navigation principale"
        >
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
