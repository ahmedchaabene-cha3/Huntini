import { useParams } from "react-router-dom";
import ReportView from "../../components/reports/ReportView";
import RewardOffer from "../../components/rewards/RewardOffer";
import RewardPanel from "../../components/rewards/RewardPanel";
import { ErrorState, SkeletonDetail } from "../../components/ui/Feedback";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { reportApi } from "../../services/endpoints";
import { tr } from "../../i18n";

/** Arbitrage d'une recompense contestee ; :id est celui du rapport. */
export default function RewardReview() {
  const { id } = useParams();
  const { data, loading, error, reload, setData } = useAsync(() => reportApi.get(id), [id], {
    revalidateOnFocus: true,
  });
  useDocumentTitle(tr("Récompense contestée"));
  if (loading) return <SkeletonDetail />;
  if (error) return <ErrorState error={error} onRetry={reload} titleAs="h1" />;
  return (
    <ReportView
      report={data}
      setReport={setData}
      crumbs={[{ to: "/administration/litiges", label: tr("Litiges") }]}
      side={
        <>
          <RewardPanel report={data} setReport={setData} />
          <div className="card stack">
            <h2 className="h3">{tr("Offre à l’envoi du rapport")}</h2>
            <RewardOffer reward={data.reward_offer} highlight={data.severity_final} />
          </div>
        </>
      }
    />
  );
}
