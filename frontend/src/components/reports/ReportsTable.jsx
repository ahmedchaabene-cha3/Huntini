import { Link, useNavigate } from "react-router-dom";
import { timeAgo } from "../../utils/format";
import { SeverityChip, StatusChip } from "../ui/Chips";
import TableScroll from "../ui/TableScroll";
import { tr } from "../../i18n";

/**
 * Tableau de rapports (etudiant et organisation).
 *
 * Props :
 * - reports : lignes de l'API ; basePath : prefixe des liens de detail
 * - mode : "student" (programme + points) ou "org" (auteur + gravite estimee)
 * - compact : masque la colonne N° (tableaux de bord)
 *
 * Toute la ligne est cliquable a la souris ; le lien du titre reste la cible clavier
 * et lecteur d'ecran (le clic sur la ligne n'est qu'un raccourci).
 */
export default function ReportsTable({ reports, mode = "student", basePath, compact = false }) {
  const navigate = useNavigate();
  return (
    <TableScroll label={mode === "org" ? tr("Rapports reçus") : tr("Mes rapports")}>
      <table>
        <thead>
          <tr>
            {!compact && (
              <th scope="col" className="hide-s">
                {tr("N°")}
              </th>
            )}
            <th scope="col">{tr("Rapport")}</th>
            <th scope="col" className="hide-s">
              {mode === "org" ? tr("Gravité estimée") : tr("Gravité")}
            </th>
            <th scope="col">{tr("Statut")}</th>
            {mode === "student" ? (
              <th scope="col" className="num hide-s">
                Points
              </th>
            ) : (
              <th scope="col" className="hide-s">
                {tr("Reçu")}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr
              key={r.id}
              className="clickable"
              onClick={(e) => {
                if (e.target.tagName !== "A") navigate(`${basePath}/${r.id}`);
              }}
            >
              {!compact && <td className="mono nowrap hide-s">{r.ref}</td>}
              <td>
                <Link to={`${basePath}/${r.id}`}>{r.title}</Link>
                <div className="muted hide-s">
                  {mode === "org" ? tr("par {0} · {1}", r.author, r.program.name) : r.program.name}
                </div>
              </td>
              <td className="hide-s">
                <SeverityChip value={r.severity_final || r.severity_estimated} />
              </td>
              <td>
                <StatusChip value={r.status} />
                {r.has_dispute && <span className="tag ml-2">{tr("Contesté")}</span>}
              </td>
              {mode === "student" ? (
                <td className="num hide-s">
                  {r.points ? (
                    <span className="pts-pos">+{r.points}</span>
                  ) : ["refused", "duplicate"].includes(r.status) ? (
                    "0"
                  ) : (
                    "–"
                  )}
                </td>
              ) : (
                <td className="hide-s muted nowrap">{timeAgo(r.created_at)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
