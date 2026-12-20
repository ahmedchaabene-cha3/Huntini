import { Component } from "react";
import ErrorScreen from "./ErrorScreen";
import { tr } from "../../i18n";

/**
 * Filet de securite global : intercepte une erreur JavaScript de rendu survenue hors des
 * routes (fournisseurs de contexte, notifications...) et affiche un ecran d'erreur dans la
 * charte au lieu d'un ecran blanc. Les erreurs des pages sont gerees par RouteError
 * (errorElement du routeur), qui garde l'en-tete et le pied de page.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    // Trace utile en developpement uniquement ; rien n'est affiche a l'utilisateur.
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorScreen
        fullPage
        title={tr("Une erreur est survenue")}
        message={tr(
          "L’application a rencontré un problème inattendu. Rechargez la page ; si le problème persiste, signalez-le-nous depuis la page Contact.",
        )}
      />
    );
  }
}
