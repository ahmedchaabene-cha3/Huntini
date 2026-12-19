import BadgeList from "../../components/badges/BadgeList";
import { ErrorState, SkeletonTable } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { studentApi } from "../../services/endpoints";

export default function Badges() {
  useDocumentTitle("Mes badges");
  const { data, loading, error, reload } = useAsync(() => studentApi.badges(), []);
  const earned = data?.badges.filter((b) => b.earned).length ?? 0;
  return (
    <>
      <PageHeader
        title="Mes badges"
        tag="Extension"
        sub={
          data &&
          `${earned} sur ${data.badges.length} obtenus. Les badges apparaissent sur votre profil public.`
        }
      />
      {loading ? (
        <SkeletonTable />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <div className="card">
          <h2 className="sr-only">Liste des badges</h2>
          <BadgeList badges={data.badges} />
        </div>
      )}
    </>
  );
}
