import { useCallback, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { PublicError, PublicLoading } from "../components/PublicStatus";
import { useApi } from "../hooks/useApi";
import { publicApi } from "../services/endpoints";
import type { PublicPortfolio, PublicProjectDetail } from "../types";
import { formatDate } from "../utils/format";

interface ProjectPageData {
  project: PublicProjectDetail;
  portfolio: PublicPortfolio;
}

export function PublicProjectPage() {
  const { slug = "", projectId = "" } = useParams();
  const id = Number(projectId);
  const validId = Number.isInteger(id) && id > 0;

  const load = useCallback(async (): Promise<ProjectPageData> => {
    if (!validId) throw new Error("Proyek tidak ditemukan.");
    const [project, portfolio] = await Promise.all([
      publicApi.project(slug, id),
      publicApi.portfolio(slug),
    ]);
    return { project, portfolio };
  }, [slug, id, validId]);
  const { data, loading, error, reload } = useApi(load);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `${data.project.name} · ${data.portfolio.title}`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (loading && !data) return <PublicLoading label="Memuat detail proyek..." />;

  if (!data) {
    return (
      <PublicError
        title="Proyek tidak ditemukan"
        message={
          error ?? "Proyek yang Anda cari tidak tersedia atau portofolionya sedang tidak dipublikasikan."
        }
        onRetry={reload}
      />
    );
  }

  const { project, portfolio } = data;
  const documentationBlocks = project.documentation
    ? [
        { label: "Problem Statement", value: project.documentation.problemStatement },
        { label: "Solution", value: project.documentation.solution },
        { label: "Challenges", value: project.documentation.challenges },
        { label: "Results", value: project.documentation.results },
        { label: "Lessons Learned", value: project.documentation.lessonsLearned },
      ].filter(
        (block): block is { label: string; value: string } =>
          typeof block.value === "string" && block.value.trim() !== "",
      )
    : [];

  const hasDetailContent = Boolean(project.objective) || documentationBlocks.length > 0;

  return (
    <div className="portfolio-shell">
      <header className="portfolio-nav">
        <div className="portfolio-container py-3">
          <Link
            to={`/p/${portfolio.slug}`}
            className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
          >
            <i className="bi bi-arrow-left" aria-hidden="true" />
            Kembali ke {portfolio.title || "Portofolio"}
          </Link>
        </div>
      </header>

      <main className="portfolio-container portfolio-main">
        <article>
          <div className="portfolio-card portfolio-project-hero mb-4">
            <div className="d-flex flex-wrap gap-2 mb-3">
              <span className="portfolio-chip">{project.projectType}</span>
              {project.category ? <span className="portfolio-chip">{project.category}</span> : null}
              {project.difficulty ? (
                <span className="portfolio-chip">{project.difficulty}</span>
              ) : null}
            </div>
            <h1 className="display-6 fw-bold mb-3">{project.name}</h1>
            {project.description ? (
              <p className="lead text-secondary pre-line mb-3">{project.description}</p>
            ) : null}
            {project.completedDate ? (
              <div className="small text-secondary mb-3">
                <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                Selesai {formatDate(project.completedDate)}
              </div>
            ) : null}
            {project.technologies.length > 0 ? (
              <div className="d-flex flex-wrap gap-2 mb-4">
                {project.technologies.map((technology) => (
                  <span key={technology} className="portfolio-tech-tag">
                    <i className="bi bi-cpu me-1" aria-hidden="true" />
                    {technology}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="d-flex flex-wrap gap-2">
              {project.repositoryUrl ? (
                <a
                  href={project.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  <i className="bi bi-github me-2" aria-hidden="true" />
                  Repository
                </a>
              ) : null}
              {project.demoUrl ? (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline-primary"
                >
                  <i className="bi bi-box-arrow-up-right me-2" aria-hidden="true" />
                  Live Demo
                </a>
              ) : null}
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-8">
              {project.objective ? (
                <section className="portfolio-card mb-4">
                  <h2 className="h4 fw-bold mb-2">Tujuan Proyek</h2>
                  <p className="text-secondary pre-line mb-0">{project.objective}</p>
                </section>
              ) : null}

              {documentationBlocks.length > 0 ? (
                <section className="portfolio-card">
                  <h2 className="h4 fw-bold mb-3">Dokumentasi Proyek</h2>
                  <div className="d-flex flex-column gap-4">
                    {documentationBlocks.map((block) => (
                      <div key={block.label} className="portfolio-doc-block">
                        <h3 className="h6 fw-bold text-uppercase text-primary letter-spaced mb-2">
                          {block.label}
                        </h3>
                        <p className="text-secondary pre-line mb-0">{block.value}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {!hasDetailContent ? (
                <section className="portfolio-card">
                  <h2 className="h5 fw-bold mb-2">Detail Proyek</h2>
                  <p className="text-secondary mb-0">
                    Pemilik proyek belum menambahkan dokumentasi detail untuk proyek ini.
                  </p>
                </section>
              ) : null}
            </div>

            <div className="col-lg-4">
              <section className="portfolio-card">
                <h2 className="h5 fw-bold mb-3">Resource &amp; Tautan</h2>
                {project.resources.length === 0 ? (
                  <p className="text-secondary small mb-0">
                    Belum ada resource tambahan untuk proyek ini.
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {project.resources.map((resource, index) => (
                      <div key={`${resource.url}-${index}`} className="portfolio-resource-item">
                        <div className="small text-secondary text-uppercase letter-spaced fw-semibold mb-1">
                          {resource.type}
                        </div>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="fw-semibold text-break d-inline-block"
                        >
                          {resource.title || resource.url}
                          <i className="bi bi-box-arrow-up-right ms-1 small" aria-hidden="true" />
                        </a>
                        {resource.description ? (
                          <p className="small text-secondary mb-0 mt-1">{resource.description}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </article>
      </main>

      <footer className="portfolio-footer">
        <div className="portfolio-container d-flex flex-wrap justify-content-between gap-2">
          <Link to={`/p/${portfolio.slug}`} className="text-decoration-none">
            <i className="bi bi-arrow-left me-1" aria-hidden="true" />
            {portfolio.title || "Portofolio"}
          </Link>
          <span className="text-secondary">Dibangun dengan MyDevSpace</span>
        </div>
      </footer>
    </div>
  );
}
