// Imports dynamiques des pages : une seule liste, partagee par React.lazy (pages.js)
// et par le prechargement au survol des liens (prefetch.js). Chaque page devient un
// chunk separe au build (code splitting).
export const loaders = {
  // Layout des espaces connectes (barre laterale) : inutile aux visiteurs.
  AppLayout: () => import("../components/layout/AppLayout"),

  Home: () => import("../pages/public/Home"),
  Programs: () => import("../pages/public/Programs"),
  ProgramDetail: () => import("../pages/public/ProgramDetail"),
  Leaderboard: () => import("../pages/public/Leaderboard"),
  Researcher: () => import("../pages/public/Researcher"),
  HowItWorks: () => import("../pages/public/HowItWorks"),
  Guides: () => import("../pages/public/Guides"),
  Academy: () => import("../pages/public/Academy"),
  About: () => import("../pages/public/About"),
  Contact: () => import("../pages/public/Contact"),
  Legal: () => import("../pages/public/Legal"),
  NotFound: () => import("../pages/public/NotFound"),
  Login: () => import("../pages/auth/Login"),
  Register: () => import("../pages/auth/Register"),
  Verify: () => import("../pages/auth/Verify"),
  ForgotPassword: () => import("../pages/auth/ForgotPassword"),

  StudentDashboard: () => import("../pages/student/Dashboard"),
  SubmitReport: () => import("../pages/student/SubmitReport"),
  MyReports: () => import("../pages/student/MyReports"),
  StudentReport: () => import("../pages/student/StudentReport"),
  StudentProfile: () => import("../pages/student/Profile"),
  Badges: () => import("../pages/student/Badges"),

  OrgDashboard: () => import("../pages/org/Dashboard"),
  OrgPrograms: () => import("../pages/org/Programs"),
  ProgramEditor: () => import("../pages/org/ProgramEditor"),
  ProgramStats: () => import("../pages/org/ProgramStats"),
  OrgReports: () => import("../pages/org/Reports"),
  QualifyReport: () => import("../pages/org/QualifyReport"),
  OrgProfile: () => import("../pages/org/Profile"),

  AdminDashboard: () => import("../pages/admin/Dashboard"),
  AdminPrograms: () => import("../pages/admin/Programs"),
  ProgramReview: () => import("../pages/admin/ProgramReview"),
  Disputes: () => import("../pages/admin/Disputes"),
  Arbitration: () => import("../pages/admin/Arbitration"),
  RewardReview: () => import("../pages/admin/RewardReview"),
  Users: () => import("../pages/admin/Users"),
};
