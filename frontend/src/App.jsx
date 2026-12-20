// Routes : reprennent les URL prevues au sitemap de l'objectif 2 (section 1).
// Les pages sont importees depuis routes/pages.js (React.lazy, un chunk par page).
import { createBrowserRouter, createRoutesFromElements, Route } from "react-router-dom";
import { GuestOnly, RootLayout, SiteLayout } from "./components/layout/Layouts";
import RouteError from "./components/layout/RouteError";
import { pages as P } from "./routes/pages";
import { setPrefetchRoutes } from "./routes/prefetch";

// Routeur "data" de React Router : necessaire pour useBlocker (confirmation avant de quitter un
// formulaire) et pour errorElement (page d'erreur au lieu d'un ecran blanc).
export const routes = createRoutesFromElements(
  // errorElement racine : erreur dans l'en-tete ou le pied de page (rare).
  <Route element={<RootLayout />} errorElement={<RouteError />}>
    <Route element={<SiteLayout />}>
      {/* errorElement des pages : l'erreur remplace la page, l'en-tete et le pied de page restent. */}
      <Route errorElement={<RouteError />}>
        <Route index element={<P.Home />} />
        <Route path="programmes" element={<P.Programs />} />
        <Route path="programmes/:slug" element={<P.ProgramDetail />} />
        <Route path="classement" element={<P.Leaderboard />} />
        <Route path="chercheurs/:username" element={<P.Researcher />} />
        <Route path="comment-ca-marche" element={<P.HowItWorks />} />
        <Route path="guides" element={<P.Guides />} />
        <Route path="apprendre" element={<P.Academy />} />
        <Route path="a-propos" element={<P.About />} />
        <Route path="contact" element={<P.Contact />} />
        <Route path="mentions-legales" element={<P.Legal />} />
        <Route
          path="connexion"
          element={
            <GuestOnly>
              <P.Login />
            </GuestOnly>
          }
        />
        <Route
          path="inscription"
          element={
            <GuestOnly signup>
              <P.Register />
            </GuestOnly>
          }
        />
        <Route path="inscription/verification" element={<P.Verify />} />
        <Route path="mot-de-passe-oublie" element={<P.ForgotPassword />} />

        <Route element={<P.AppLayout role="student" />}>
          <Route path="etudiant" element={<P.StudentDashboard />} />
          <Route path="etudiant/rapports" element={<P.MyReports />} />
          <Route path="etudiant/rapports/:id" element={<P.StudentReport />} />
          <Route path="etudiant/profil" element={<P.StudentProfile />} />
          <Route path="etudiant/badges" element={<P.Badges />} />
          <Route path="programmes/:slug/rapport" element={<P.SubmitReport />} />
        </Route>

        <Route element={<P.AppLayout role="organization" />}>
          <Route path="organisation" element={<P.OrgDashboard />} />
          <Route path="organisation/programmes" element={<P.OrgPrograms />} />
          <Route path="organisation/programmes/nouveau" element={<P.ProgramEditor />} />
          <Route path="organisation/programmes/:id" element={<P.ProgramEditor />} />
          <Route path="organisation/programmes/:id/stats" element={<P.ProgramStats />} />
          <Route path="organisation/rapports" element={<P.OrgReports />} />
          <Route path="organisation/rapports/:id" element={<P.QualifyReport />} />
          <Route path="organisation/profil" element={<P.OrgProfile />} />
        </Route>

        <Route element={<P.AppLayout role="admin" />}>
          <Route path="administration" element={<P.AdminDashboard />} />
          <Route path="administration/programmes" element={<P.AdminPrograms />} />
          <Route path="administration/programmes/:id" element={<P.ProgramReview />} />
          <Route path="administration/litiges" element={<P.Disputes />} />
          <Route path="administration/litiges/:id" element={<P.Arbitration />} />
          <Route path="administration/recompenses/:id" element={<P.RewardReview />} />
          <Route path="administration/utilisateurs" element={<P.Users />} />
        </Route>

        <Route path="*" element={<P.NotFound />} />
      </Route>
    </Route>
  </Route>,
);

export const router = createBrowserRouter(routes);

// Le prechargement au survol d'un lien retrouve la page visee dans ces memes routes.
setPrefetchRoutes(routes);
