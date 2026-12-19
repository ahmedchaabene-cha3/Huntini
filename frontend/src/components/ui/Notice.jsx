/**
 * Message contextuel (classe .notice de la charte).
 *
 * Props :
 * - tone : "info" | "ok" | "bad" | "warn" | "teal"
 * - icon : icone Lucide facultative ; children : contenu du message
 * Les autres props (role, aria-live...) sont transmises au conteneur.
 */
export default function Notice({ tone = "info", icon: Icon, children, className = "", ...rest }) {
  return (
    <div className={`notice ${tone} ${className}`.trim()} {...rest}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      <span>{children}</span>
    </div>
  );
}
