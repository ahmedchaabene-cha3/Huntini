import { tr } from "../i18n";
// Regles communes aux formulaires : message d'erreur, ou false si la valeur est correcte.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 12; // meme minimum que le serveur (AUTH_PASSWORD_VALIDATORS)

export const emailError = (email) => !EMAIL_RE.test(email) && tr("Adresse email invalide.");

export const passwordError = (pwd) => pwd.length < PASSWORD_MIN && tr("12 caractères minimum.");
