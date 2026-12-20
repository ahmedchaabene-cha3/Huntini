import { Link } from "react-router-dom";
import { timeAgo } from "../../utils/format";
import { ProgramStatusChip } from "../ui/Chips";
import TableScroll from "../ui/TableScroll";
import { tr } from "../../i18n";

/**
 * Tableau des programmes cote administration (a valider, publies...).
 *
 * Props : programs ; showStatus : colonne « État » a la place de « Reçu ».
 */
export default function ProgramsReviewTable({ programs, showStatus = false }) {
  return (
    <TableScroll label={tr("Programmes")}>
      <table>
        <thead>
          <tr>
            <th scope="col">{tr("Programme")}</th>
            <th scope="col" className="hide-s">
              {tr("Périmètre")}
            </th>
            {showStatus ? (
              <th scope="col">{tr("État")}</th>
            ) : (
              <th scope="col" className="hide-s">
                {tr("Reçu")}
              </th>
            )}
            <th scope="col">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {programs.map((p) => (
            <tr key={p.id}>
              <td>
                <Link to={`/administration/programmes/${p.id}`}>{p.name}</Link>
                <div className="muted hide-s">{p.org.name}</div>
              </td>
              <td className="mono hide-s">{p.primary_domain}</td>
              {showStatus ? (
                <td>
                  <ProgramStatusChip value={p.status} />
                </td>
              ) : (
                <td className="muted hide-s">{timeAgo(p.created_at)}</td>
              )}
              <td className="num">
                <Link
                  className="btn btn-secondary btn-sm"
                  to={`/administration/programmes/${p.id}`}
                  aria-label={`${p.status === "pending" ? tr("Examiner") : tr("Ouvrir")} ${p.name}`}
                >
                  {p.status === "pending" ? tr("Examiner") : tr("Ouvrir")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
