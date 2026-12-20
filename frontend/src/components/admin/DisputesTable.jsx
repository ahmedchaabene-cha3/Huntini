import { Link } from "react-router-dom";
import { timeAgo } from "../../utils/format";
import { StatusChip } from "../ui/Chips";
import TableScroll from "../ui/TableScroll";
import { tr } from "../../i18n";

/**
 * Tableau des litiges (tableau de bord et page Litiges de l'administration).
 *
 * Props : disputes : lignes renvoyees par /api/admin/disputes/
 */
export default function DisputesTable({ disputes }) {
  return (
    <TableScroll label={tr("Litiges")}>
      <table>
        <thead>
          <tr>
            <th scope="col">{tr("Litige")}</th>
            <th scope="col">{tr("Décision contestée")}</th>
            <th scope="col" className="hide-s">
              {tr("Ouvert")}
            </th>
            <th scope="col">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {disputes.map((d) => (
            <tr key={d.id}>
              <td>
                <Link to={`/administration/litiges/${d.id}`}>
                  {d.report.ref} · {d.report.title}
                </Link>
                <div className="muted hide-s">
                  {tr("contesté par")} {d.report.author} · {d.report.program}
                </div>
              </td>
              <td>
                <StatusChip value={d.contested_status} />
              </td>
              <td className="muted hide-s">{timeAgo(d.created_at)}</td>
              <td className="num">
                <Link
                  className="btn btn-secondary btn-sm"
                  to={`/administration/litiges/${d.id}`}
                  aria-label={tr(
                    "{0} le litige {1}",
                    d.status === "open" ? tr("Arbitrer") : tr("Voir"),
                    d.report.ref,
                  )}
                >
                  {d.status === "open" ? tr("Arbitrer") : tr("Voir")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
