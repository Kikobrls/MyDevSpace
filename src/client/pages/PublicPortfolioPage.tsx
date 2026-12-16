import { useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import { PortfolioView } from "../components/PortfolioView";
import { PublicError, PublicLoading } from "../components/PublicStatus";
import { useApi } from "../hooks/useApi";
import { publicApi } from "../services/endpoints";

export function PublicPortfolioPage() {
  const { slug = "" } = useParams();
  const load = useCallback(() => publicApi.portfolio(slug), [slug]);
  const { data, loading, error, reload } = useApi(load);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `${data.title} · Portofolio`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (loading && !data) return <PublicLoading />;

  if (!data) {
    return (
      <PublicError
        title="Portofolio tidak ditemukan"
        message={
          error ?? "Portofolio yang Anda cari tidak tersedia atau sedang tidak dipublikasikan."
        }
        onRetry={reload}
      />
    );
  }

  return <PortfolioView data={data} projectBasePath={`/p/${data.slug}`} />;
}
