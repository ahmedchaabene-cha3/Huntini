import Hunter from "./Hunter";

/** Hunter et sa bulle, a glisser dans une page. Props : mood, size (voir Hunter) ; children. */
export default function HunterSays({ mood, size = 84, children }) {
  return (
    <div className="hunter-says">
      <Hunter mood={mood} size={size} />
      <p className="bubble small">{children}</p>
    </div>
  );
}
