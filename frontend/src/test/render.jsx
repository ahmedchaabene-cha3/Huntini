// Outils de test : rendu d'une page dans ses fournisseurs (session, notifications, routeur)
// et verification d'accessibilite automatisee avec axe-core.
import { cleanup, render } from "@testing-library/react";
import axe from "axe-core";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";

afterEach(cleanup);

// jsdom n'implemente pas <canvas> ; axe-core le sonde (icones en ligature) : on renvoie null
// au lieu de laisser jsdom afficher « Not implemented » dans la sortie des tests.
HTMLCanvasElement.prototype.getContext = () => null;

/**
 * Rend `element` a l'URL `url`, pour le motif de route `path` (routeur « data », comme
 * l'application : necessaire a useBlocker). Les routes `extra` permettent de tester les liens.
 */
export function renderRoute(element, { path = "/", url = path, errorElement, extra = [] } = {}) {
  const router = createMemoryRouter([{ path, element, errorElement }, ...extra], {
    initialEntries: [url],
  });
  return render(
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </AuthProvider>
    </ToastProvider>,
  );
}

/**
 * Lance axe-core (regles WCAG 2.0/2.1 A et AA) sur le conteneur rendu et renvoie les violations.
 * Le contraste des couleurs est desactive : jsdom ne calcule pas la mise en page ; il est
 * verifie dans un vrai navigateur (Lighthouse, audit axe dans Chrome).
 */
export async function a11yViolations(container) {
  const result = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map(
    (v) => `${v.id} : ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
}
