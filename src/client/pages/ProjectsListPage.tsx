import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { ProjectFormModal } from "../components/ProjectFormModal";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { projectApi, skillsApi } from "../services/endpoints";
import {
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type Project,
} from "../types";
import { formatDate, formatRange } from "../utils/format";

export function ProjectsListPage() {
  const toast = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(
    () => projectApi.list({ page, pageSize: 6, search, status, type }),
    [page, search, status, type],
  );
  const { data, loading, error, reload } = useApi(load);
  const loadSkills = useCallback(() => skillsApi.list(), []);
  const { data: skills } = useApi(loadSkills);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await projectApi.remove(deleting.id);
      toast("Proyek berhasil dihapus.");
      setDeleting(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setDeleteBusy(false);
    }
  };

  const hasFilters = search !== "" || status !== "" || type !== "";

  const resetFilters = () => {
    setSearchInput("");
    setStatus("");
    setType("");
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Kelola proyek, tugas, teknologi, dokumentasi, dan resource proyek."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Proyek
          </button>
        }
      />

      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-lg-6">
              <label htmlFor="project-search" className="form-label small fw-semibold">
                Cari proyek
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  id="project-search"
                  className="form-control"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari nama atau deskripsi proyek..."
                />
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <label htmlFor="project-filter-status" className="form-label small fw-semibold">
                Status
              </label>
              <select
                id="project-filter-status"
                className="form-select"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua status</option>
                {PROJECT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-lg-3">
              <label htmlFor="project-filter-type" className="form-label small fw-semibold">
                Jenis proyek
              </label>
              <select
                id="project-filter-type"
                className="form-select"
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua jenis</option>
                {PROJECT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {hasFilters ? (
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
              <span className="small text-muted">
                {data ? `${data.total} proyek ditemukan` : "Memuat..."}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={resetFilters}
              >
                Reset filter
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat proyek..." /> : null}

      {data && data.items.length === 0 ? (
        <div className="card border-0">
          <EmptyState
            icon="bi-kanban"
            title={hasFilters ? "Tidak ada proyek yang cocok" : "Belum ada proyek"}
            description={
              hasFilters
                ? "Coba ubah kata kunci atau filter status dan jenis proyek."
                : "Mulai dokumentasikan proyek pertama beserta tugas dan teknologinya."
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={resetFilters}>
                  Reset filter
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  Tambah Proyek
                </button>
              )
            }
          />
        </div>
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="row g-3">
            {data.items.map((project) => {
              const { total, done, inProgress, todo } = project.taskStats;
              const percent = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={project.id} className="col-md-6 col-xxl-4">
                  <article className="card border-0 project-card h-100">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <StatusBadge status={project.status} />
                        <span className="badge text-bg-light border">{project.projectType}</span>
                        {project.difficulty ? (
                          <span className="badge text-bg-light border">{project.difficulty}</span>
                        ) : null}
                      </div>

                      <h2 className="h5 fw-bold mb-1">
                        <Link to={`/projects/${project.id}`} className="text-decoration-none">
                          {project.name}
                        </Link>
                      </h2>
                      {project.category ? (
                        <div className="small text-primary fw-semibold mb-2">{project.category}</div>
                      ) : null}

                      <p className="small text-secondary clamp-3 mb-3">
                        {project.description || "Belum ada deskripsi proyek."}
                      </p>

                      {project.skills.length > 0 ? (
                        <div className="d-flex flex-wrap gap-1 mb-3">
                          {project.skills.map((skill) => (
                            <span key={skill.id} className="badge text-bg-primary-subtle border">
                              {skill.name}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-auto">
                        <div className="d-flex justify-content-between align-items-center small mb-1">
                          <span className="fw-semibold">Progres tugas</span>
                          <span className="text-muted">
                            {done}/{total} selesai
                          </span>
                        </div>
                        <div
                          className="progress mb-2"
                          role="progressbar"
                          aria-label="Progres tugas"
                          aria-valuenow={percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          style={{ height: 8 }}
                        >
                          <div
                            className="progress-bar bg-success"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="d-flex flex-wrap gap-2 small text-muted mb-3">
                          <span>{todo} todo</span>
                          <span>·</span>
                          <span>{inProgress} in progress</span>
                          <span>·</span>
                          <span>{done} done</span>
                        </div>

                        <div className="d-flex flex-wrap gap-3 small text-muted mb-3">
                          <span>
                            <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                            {formatRange(project.startDate, project.completedDate, "Sekarang")}
                          </span>
                          {project.completedDate ? (
                            <span>
                              <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                              {formatDate(project.completedDate)}
                            </span>
                          ) : null}
                        </div>

                        <div className="d-flex flex-wrap gap-2">
                          <Link to={`/projects/${project.id}`} className="btn btn-sm btn-primary">
                            <i className="bi bi-eye me-1" aria-hidden="true" /> Detail
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openEdit(project)}
                          >
                            <i className="bi bi-pencil me-1" aria-hidden="true" /> Ubah
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleting(project)}
                          >
                            <i className="bi bi-trash me-1" aria-hidden="true" /> Hapus
                          </button>
                          {project.repositoryUrl ? (
                            <a
                              href={project.repositoryUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-sm btn-outline-secondary"
                              aria-label={`Repository ${project.name}`}
                            >
                              <i className="bi bi-github" aria-hidden="true" />
                            </a>
                          ) : null}
                          {project.demoUrl ? (
                            <a
                              href={project.demoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-sm btn-outline-secondary"
                              aria-label={`Demo ${project.name}`}
                            >
                              <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      ) : null}

      <ProjectFormModal
        open={modalOpen}
        editing={editing}
        skills={skills ?? []}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          reload();
        }}
      />

      <ConfirmModal
        open={deleting !== null}
        title="Hapus Proyek"
        message={
          deleting
            ? `Hapus proyek "${deleting.name}"? Seluruh tugas, dokumentasi, resource, dan relasi portofolio proyek ini ikut terhapus.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
