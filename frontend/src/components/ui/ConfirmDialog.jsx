import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { usePresence } from "../../hooks/usePresence";
import { Spinner } from "./Feedback";
import { tr } from "../../i18n";

const FOCUSABLE = "button:not(:disabled), textarea, input, select, [href]";

/**
 * Boite de confirmation accessible : role dialog + aria-modal, focus place sur « Annuler »
 * (choix sans risque), piege de focus, Echap pour fermer, focus rendu a l'element d'origine,
 * animations d'ouverture et de fermeture.
 *
 * Props :
 * - open, title, children (texte d'explication), confirmLabel
 * - tone : "primary" | "danger" | "success" (couleur du bouton de confirmation)
 * - busy : envoi en cours (boutons desactives, Echap inactif)
 * - onConfirm, onClose
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = tr("Confirmer"),
  tone = "primary",
  busy,
  onConfirm,
  onClose,
}) {
  const ref = useRef(null);
  const uid = useId();
  const [mounted, leaving] = usePresence(open);
  // Pendant l'animation de sortie, on garde le dernier contenu affiche.
  const last = useRef({ title, children, confirmLabel, tone });
  if (open) last.current = { title, children, confirmLabel, tone };
  const view = last.current;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const node = ref.current;
    const focusables = () => [...node.querySelectorAll(FOCUSABLE)];
    focusables()[0]?.focus();
    function onKey(e) {
      if (e.key === "Escape" && !busy) onClose();
      if (e.key === "Tab") {
        const items = focusables();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, busy, onClose]);

  if (!mounted) return null;
  const btnClass = {
    primary: "btn-primary",
    danger: "btn-danger-solid",
    success: "btn-success",
  }[view.tone];
  // Portail : l'animation des pages (transform) limiterait sinon le fond au contenu.
  return createPortal(
    // Le clic sur le fond est un raccourci souris ; au clavier, Echap ferme la boite.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={`modal-backdrop${leaving ? " is-leaving" : ""}`}
      onMouseDown={(e) => e.target === e.currentTarget && !busy && open && onClose()}
    >
      <div
        className="modal stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-desc`}
        ref={ref}
      >
        <h2 id={`${uid}-title`}>{view.title}</h2>
        <div id={`${uid}-desc`} className="stack muted small">
          {view.children}
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={busy || leaving}
          >
            {tr("Annuler")}
          </button>
          <button
            type="button"
            className={`btn ${btnClass}`}
            onClick={onConfirm}
            disabled={busy || leaving}
            aria-busy={busy || undefined}
          >
            {busy && <Spinner />}
            {view.confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
