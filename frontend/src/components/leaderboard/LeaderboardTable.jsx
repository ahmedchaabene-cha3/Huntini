import { Link } from "react-router-dom";
import TableScroll from "../ui/TableScroll";

/**
 * Tableau du classement (page Classement et tableau de bord etudiant).
 *
 * Props :
 * - rows : [{ rank, username, validated, points }] ; me : pseudo de l'utilisateur connecte
 *   (ligne mise en avant) ; compact : masque la colonne « Failles validées »
 */
export default function LeaderboardTable({ rows, me, compact = false }) {
  return (
    <TableScroll label="Classement des chercheurs">
      <table>
        <thead>
          <tr>
            <th scope="col">Rang</th>
            <th scope="col">Chercheur</th>
            {!compact && (
              <th scope="col" className="num">
                Failles validées
              </th>
            )}
            <th scope="col" className="num">
              Points
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.username}
              className={r.username === me ? "me" : undefined}
              aria-current={r.username === me ? "true" : undefined}
            >
              <td>
                <span className={`rank${r.rank <= 3 ? ` rank-${r.rank}` : ""}`}>{r.rank}</span>
              </td>
              <td>
                <Link to={`/chercheurs/${r.username}`}>{r.username}</Link>
                {r.username === me && <span className="muted small"> (vous)</span>}
              </td>
              {!compact && <td className="num">{r.validated}</td>}
              <td className="num">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
