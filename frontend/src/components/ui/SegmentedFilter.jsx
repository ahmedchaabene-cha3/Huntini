/**
 * Filtre a choix unique sous forme de boutons segmentes (aria-pressed).
 *
 * Props :
 * - label : nom accessible du groupe (ex. "Filtrer par statut")
 * - options : [[valeur, libelle], ...] ; value : valeur active ; onChange(valeur)
 */
export default function SegmentedFilter({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}
