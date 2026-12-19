import Breadcrumbs from "./Breadcrumbs";

/**
 * En-tete d'une page de l'espace connecte : fil d'Ariane, titre (le seul h1 de la page),
 * sous-titre et actions alignees a droite.
 *
 * Props :
 * - title : texte du h1 ; crumbs : elements du fil d'Ariane (voir Breadcrumbs)
 * - sub : sous-titre (texte) ; tag : etiquette a cote du titre (ex. "Extension")
 * - actions : boutons ou liens ; children : contenu supplementaire sous le titre
 */
export function PageHeader({ title, crumbs, sub, tag, actions, children }) {
  return (
    <div className="page-title">
      <div className="grow">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className={`row${crumbs ? " mt-2" : ""}`}>
          <h1>{title}</h1>
          {tag && <span className="tag tag-ext">{tag}</span>}
        </div>
        {sub && <p className="muted small sub">{sub}</p>}
        {children}
      </div>
      {actions && <div className="row page-actions">{actions}</div>}
    </div>
  );
}

/**
 * En-tete des pages publiques (bandeau gris du prototype).
 *
 * Props : title (h1), lead (chapo), crumbs (fil d'Ariane), tag, children (contenu libre).
 */
export function PageHero({ title, lead, crumbs, tag, children }) {
  return (
    <section className="prose-hero">
      <div className="wrap">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {title && (
          <div className={`row${crumbs ? " mt-3" : ""}`}>
            <h1>{title}</h1>
            {tag && <span className="tag tag-ext">{tag}</span>}
          </div>
        )}
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
