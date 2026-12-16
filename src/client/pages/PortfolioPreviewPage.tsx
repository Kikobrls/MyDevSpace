import { useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/Badges";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { PortfolioView } from "../components/PortfolioView";
import { useApi } from "../hooks/useApi";
import { portfolioApi } from "../services/endpoints";
import type { Portfolio, PublicPortfolio } from "../types";

interface PreviewData {
  preview: PublicPortfolio;
  portfolio: Portfolio;
}

export function PortfolioPreviewPage() {
  const load = useCallback(async (): Promise<PreviewData> => {
    const [preview, portfolio] = await Promise.all([portfolioApi.preview(), portfolioApi.get()]);
    return { preview, portfolio };
  }, []);
  const { data, loading, error, reload } = useApi(load);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `Preview · ${data.preview.title || "Portofolio"}`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (loading && !data) return <Loading label="Menyiapkan preview portofolio..." />;

  if (!data) {
    return (
      <div>
        <ErrorAlert message={error ?? "Preview portofolio tidak dapat dimuat."} />
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={reload}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" /> Coba Lagi
          </button>
          <Link to="/portfolio" className="btn btn-light">
            Kembali ke Portfolio Builder
          </Link>
        </div>
      </div>
    );
  }

  const { preview, portfolio } = data;
  const isPublic = portfolio.visibility === "public";

  return (
    <div>
      <div className="preview-bar rounded-4 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="badge text-bg-warning">Mode Preview</span>
            <span className="fw-semibold">Pratinjau Portofolio</span>
            <Badge
              label={isPublic ? "Public" : "Private"}
              variant={isPublic ? "success" : "secondary"}
            />
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/portfolio" className="btn btn-sm btn-outline-light">
              <i className="bi bi-arrow-left me-1" aria-hidden="true" /> Kembali ke Builder
            </Link>
            {isPublic ? (
              <a
                href={`/p/${portfolio.slug}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-light"
              >
                <i className="bi bi-box-arrow-up-right me-1" aria-hidden="true" /> Buka Halaman Publik
              </a>
            ) : null}
          </div>
        </div>
        <div className="small text-white-50 mt-2">
          {isPublic
            ? "Ini adalah tampilan yang sama dengan yang dilihat pengunjung. Klik kartu proyek untuk membuka detail."
            : "Portofolio masih privat, jadi pengunjung belum dapat membuka halaman ini maupun detail proyeknya."}
        </div>
      </div>

      <div className="preview-frame rounded-4 overflow-hidden">
        <PortfolioView
          data={preview}
          projectBasePath={isPublic ? `/p/${portfolio.slug}` : null}
        />
      </div>
    </div>
  );
}
