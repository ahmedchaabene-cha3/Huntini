import { tr } from "../i18n";
// Roles : accueil de chaque espace et libelle affiche. Fichier separe de constants.js pour que
// le chunk d'entree (en-tete, layouts) n'embarque pas les listes utiles aux seules pages
// (severites, OWASP, comptes de demonstration...).
export const ROLE_HOME = {
  student: "/etudiant",
  organization: "/organisation",
  admin: "/administration",
};
export const ROLE_LABEL = {
  student: tr("Étudiant"),
  organization: tr("Organisation"),
  admin: tr("Administrateur"),
};
