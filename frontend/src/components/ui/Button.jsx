import { Spinner } from "./Feedback";

/**
 * Bouton de la charte (classes .btn du prototype) avec etat de chargement.
 *
 * Props :
 * - variant : "primary" (defaut) | "secondary" | "ghost" | "danger" | "danger-solid" | "success"
 * - size : "sm" | "lg" (facultatif) ; block : pleine largeur
 * - loading : remplace l'icone par un spinner, desactive le bouton et pose aria-busy
 * - icon : composant d'icone Lucide affiche avant le libelle
 * - type : "button" par defaut (preciser type="submit" dans un formulaire)
 * Les autres props (onClick, disabled, aria-*, title...) sont transmises au <button>.
 */
export default function Button({
  variant = "primary",
  size,
  block = false,
  loading = false,
  icon: Icon,
  type = "button",
  className = "",
  disabled,
  children,
  ...rest
}) {
  const classes = ["btn", `btn-${variant}`, size && `btn-${size}`, block && "btn-block", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />}
      {children}
    </button>
  );
}
