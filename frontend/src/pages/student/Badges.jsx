import BadgeList from "../../components/badges/BadgeList";
import { ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { studentApi } from "../../services/endpoints";
import { tr } from "../../i18n";

export default function Badges() {
  useDocumentTitle(tr("Mes badges"));
  const { data, loading, error, reload } = useAsync(() => studentApi.badges(), []);
  const earned = data?.badges.filter((b) => b.earned).length ?? 0;
  return (
    <>
      <PageHeader
        title={tr("Mes badges")}
        tag="Extension"
        sub={
          data &&
          tr(
            "{0} sur {1} obtenus. Les badges apparaissent sur votre profil public.",
            earned,
            data.badges.length,
          )
        }
      />
      {loading ? (
        <SkeletonTable />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <div className="card">
          <h2 className="sr-only">{tr("Liste des badges")}</h2>
          <BadgeList badges={data.badges} />
        </div>
      )}
    </>
  );
}
