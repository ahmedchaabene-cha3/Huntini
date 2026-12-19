import { Search } from "lucide-react";

/**
 * Champ de recherche avec icone (listes filtrables).
 *
 * Props :
 * - label : libelle accessible ; placeholder ; value ; onChange(texte)
 * Les autres props sont transmises a l'<input type="search">.
 */
export default function SearchField({ label, value, onChange, placeholder, ...rest }) {
  return (
    <div className="search search-inline">
      <Search className="ic" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
    </div>
  );
}
