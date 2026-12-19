/**
 * Conteneur de tableau : defilement horizontal sur petit ecran, accessible au clavier
 * (region nommee et focusable, motif recommande par WCAG pour les zones defilantes).
 *
 * Props : label (nom de la region, ex. "Mes rapports"), children (le <table>).
 */
export default function TableScroll({ label, children }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- region defilante : doit recevoir le focus clavier
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
