import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { LearningFormModal } from "../components/LearningFormModal";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { learningApi, skillsApi } from "../services/endpoints";
import {
  LEARNING_CATEGORIES,
  LEARNING_STATUSES,
  type LearningActivity,
} from "../types";
import { formatDate, formatRange } from "../utils/format";

const PAGE_SIZE = 9;

export function LearningListPage() {
  const toast = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(
    () => learningApi.list({ page, pageSize: PAGE_SIZE, search, status, category }),
    [page, search, status, category],
  );
  const { data, loading, error, reload } = useApi(load);
  const loadSkills = useCallback(() => skillsApi.list(), []);
  const { data: skills } = useApi(loadSkills);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LearningActivity | null>(null);
  const [deleting, setDeleting] = useState<LearningActivity | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (item: LearningActivity) => {
    setEditing(item);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await learningApi.remove(deleting.id);
      toast("Aktivitas belajar berhasil dihapus.");
      setDeleting(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setDeleteBusy(false);
    }
  };

  const hasFilters = search !== "" || status !== "" || category !== "";

  return (
    <div>
      <PageHeader
        title="Learning Tracker"
        subtitle="Catat aktivitas pembelajaran, sumber belajar, dan keterampilan terkait."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Aktivitas
          </button>
        }
      />

      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-lg-6">
              <label htmlFor="learning-search" className="form-label small fw-semibold">
                Cari aktivitas
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  id="learning-search"
                  className="form-control"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari judul atau deskripsi..."
                />
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <label htmlFor="learning-filter-status" className="form-label small fw-semibold">
                Status
              </label>
              <select
                id="learning-filter-status"
                className="form-select"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua status</option>
                {LEARNING_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-lg-3">
              <label htmlFor="learning-filter-category" className="form-label small fw-semibold">
                Kategori
              </label>
              <select
                id="learning-filter-category"
                className="form-select"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua kategori</option>
                {LEARNING_CATEGORIES.map((item) => (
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
                {data ? `${data.total} aktivitas ditemukan` : "Memuat..."}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={() => {
                  setSearchInput("");
                  setStatus("");
                  setCategory("");
                  setPage(1);
                }}
              >
                Reset filter
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat aktivitas belajar..." /> : null}

      {data && data.items.length === 0 ? (
        <div className="card border-0">
          <EmptyState
            icon="bi-book"
            title={hasFilters ? "Tidak ada aktivitas yang cocok" : "Belum ada aktivitas belajar"}
            description={
              hasFilters
                ? "Coba ubah kata kunci atau filter status dan kategori."
                : "Mulai dokumentasikan proses belajar Anda dengan menambahkan aktivitas pertama."
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => {
                    setSearchInput("");
                    setStatus("");
                    setCategory("");
                    setPage(1);
                  }}
                >
                  Reset filter
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  Tambah Aktivitas
                </button>
              )
            }
          />
        </div>
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="row g-3">
            {data.items.map((item) => (
              <div key={item.id} className="col-12">
                <article className="card border-0 activity-card">
                  <div className="card-body">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                          <StatusBadge status={item.status} />
                          <span className="badge text-bg-light border">{item.category}</span>
                        </div>
                        <h2 className="h5 fw-bold mb-1">
                          <Link to={`/learning/${item.id}`} className="text-decoration-none">
                            {item.title}
                          </Link>
                        </h2>
                        {item.description ? (
                          <p className="text-secondary small clamp-2 mb-2">{item.description}</p>
                        ) : null}
                        <div className="d-flex flex-wrap gap-3 small text-muted">
                          <span>
                            <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                            {formatRange(item.startDate, item.targetDate, "Sekarang")}
                          </span>
                          {item.completedDate ? (
                            <span>
                              <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                              Selesai {formatDate(item.completedDate)}
                            </span>
                          ) : null}
                          {item.sourceName || item.sourceUrl ? (
                            <span>
                              <i className="bi bi-link-45deg me-1" aria-hidden="true" />
                              {item.sourceUrl ? (
                                <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                                  {item.sourceName || "Sumber belajar"}
                                </a>
                              ) : (
                                item.sourceName
                              )}
                            </span>
                          ) : null}
                        </div>
                        {item.skills.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1 mt-2">
                            {item.skills.map((skill) => (
                              <span key={skill.id} className="badge text-bg-primary-subtle border">
                                {skill.name}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        <Link to={`/learning/${item.id}`} className="btn btn-sm btn-primary">
                          <i className="bi bi-eye me-1" aria-hidden="true" /> Detail
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => openEdit(item)}
                        >
                          <i className="bi bi-pencil me-1" aria-hidden="true" /> Ubah
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setDeleting(item)}
                        >
                          <i className="bi bi-trash me-1" aria-hidden="true" /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      ) : null}

      <LearningFormModal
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
        title="Hapus Aktivitas Belajar"
        message={
          deleting
            ? `Hapus aktivitas "${deleting.title}"? Semua catatan dan bukti di dalamnya juga akan dihapus permanen.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
