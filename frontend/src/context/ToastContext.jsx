import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { prefersReducedMotion } from "../hooks/usePresence";
import { tr } from "../i18n";

const ToastContext = createContext(null);
const EXIT_MS = 180; // duree de l'animation de sortie (cf. .toast.is-leaving)

/**
 * Notifications (toasts) : useToast().success(message) / .error(message).
 * Les succes sont annonces poliment (role status), les erreurs immediatement (role alert).
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // Sortie animee : le toast passe en « leaving », puis il est retire.
  const dismiss = useCallback(
    (id) => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
      setTimeout(() => remove(id), prefersReducedMotion() ? 0 : EXIT_MS);
    },
    [remove],
  );

  const push = useCallback(
    (message, tone = "success") => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 7000 : 4500);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      success: (m) => push(m, "success"),
      error: (m) => push(m, "error"),
    }),
    [push],
  );

  const render = (tone) =>
    toasts
      .filter((t) => t.tone === tone)
      .map((t) => (
        <div key={t.id} className={`toast ${t.tone}${t.leaving ? " is-leaving" : ""}`}>
          <span className="t-ic">
            {t.tone === "error" ? (
              <AlertCircle size={18} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" />
            )}
          </span>
          <span>{t.message}</span>
          <button
            className="close"
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label={tr("Fermer la notification")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ));

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts">
        <div role="status" aria-live="polite" className="toast-region">
          {render("success")}
        </div>
        <div role="alert" aria-live="assertive" className="toast-region">
          {render("error")}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
