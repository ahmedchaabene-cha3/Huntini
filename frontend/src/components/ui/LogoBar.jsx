import { Cloud, Cookie, Cpu, Flame, Flower2, Landmark, Ship, TreeDeciduous } from "lucide-react";
import ensi from "../../assets/logos/ensi.webp";
import enit from "../../assets/logos/enit.webp";
import ept from "../../assets/logos/ept.webp";
import insat from "../../assets/logos/insat.webp";
import supcom from "../../assets/logos/supcom.webp";
import { tr } from "../../i18n";

// Ecoles dont les adresses email sont acceptees a l'inscription (UNIVERSITY_EMAIL_DOMAINS).
// Logos officiels, propriete de chaque ecole : ils indiquent seulement qui peut s'inscrire.
const SCHOOLS = [
  ["SUP’COM", supcom],
  ["ENIT", enit],
  ["EPT", ept],
  ["ENSI", ensi],
  ["INSAT", insat],
];

const FIRMS = [
  ["Harissa Security", Flame],
  ["Couscous Cloud", Cloud],
  ["Jasmin Systems", Flower2],
  ["Brika Bytes", Cookie],
  ["Carthago Labs", Landmark],
  ["Zitouna Code", TreeDeciduous],
  ["Felouka Data", Ship],
  ["Chakchouka Chips", Cpu],
];

/** Une ligne defilante. Liste repetee `copies` fois ; seule la premiere est lue a voix haute. */
function Track({ label, items, copies, reverse }) {
  return (
    <div className="logo-row">
      <p className="small muted">{label}</p>
      <div className="logo-window">
        <div className={`logo-track${reverse ? " reverse" : ""}`} style={{ "--copies": copies }}>
          {Array.from({ length: copies }, (_, i) => (
            <ul key={i} className="logo-group" aria-label={label} aria-hidden={i > 0 || undefined}>
              {items.map(([name, Logo]) => (
                <li key={name}>
                  {typeof Logo === "string" ? (
                    <img src={Logo} alt={name} height="52" />
                  ) : (
                    <>
                      <Logo size={20} aria-hidden="true" />
                      {name}
                    </>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Bandeau defilant de l'accueil : ecoles et partenaires. Le survol met la ligne en pause. */
export default function LogoBar() {
  return (
    <section className="logo-bar" aria-label={tr("Écoles et partenaires")}>
      <div className="wrap">
        <Track
          label={tr("Ouvert à tous les hunters étudiants, notamment de")}
          items={SCHOOLS}
          copies={4}
        />
        <Track label={tr("Partenaires")} items={FIRMS} copies={2} reverse />
      </div>
    </section>
  );
}
