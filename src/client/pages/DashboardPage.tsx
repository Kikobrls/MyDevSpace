import { useCallback } from "react";
import { Link } from "react-router-dom";
import { Badge, StatusBadge } from "../components/Badges";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { dashboardApi } from "../services/endpoints";
import type { DashboardSummary } from "../types";
import { formatDateTime } from "../utils/format";

const LEARNING_STATUS_ORDER = ["Planned", "In Progress", "Completed", "On Hold", "Cancelled"];

export function DashboardPage() {
  const load = useCallback(() => dashboardApi.get(), []);
  const { data, loading, error } = useApi(load);

  if (loading && !data) return <Loading label="Memuat ringkasan dashboard..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Dashboard</h1>
          <p className="text-muted mb-0">Ringkasan perkembangan belajar, proyek, dan portofolio Anda.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/learning" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Aktivitas Belajar
          </Link>
          <Link to="/projects" className="btn btn-outline-primary">
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Proyek
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} />

      {data ? <DashboardContent data={data} /> : null}
    </div>
  );
}

function DashboardContent({ data }: { data: DashboardSummary }) {
  const { counts, profile, portfolio } = data;
  const name = profile?.fullName?.trim();

  return (
    <>
      <div className="card border-0 welcome-card mb-4">
        <div className="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            {profile?.photoUrl ? (
              <img src={profile.photoUrl} alt="" className="avatar avatar-lg" />
            ) : (
              <span className="avatar avatar-lg avatar-placeholder">
                <i className="bi bi-person-fill" aria-hidden="true" />
              </span>
            )}
            <div>
              <div className="text-muted small mb-1">Selamat datang kembali</div>
              <h2 className="h4 fw-bold mb-1">{name || "Pemilik MyDevSpace"}</h2>
              <div className="text-muted">{profile?.headline || "Lengkapi headline profesional di halaman Profile."}</div>
            </div>
          </div>
          <div className="text-md-end">
            <div className="small text-muted mb-1">Status portofolio</div>
            {portfolio ? (
              <>
                <Badge
                  label={portfolio.visibility === "public" ? "Public" : "Private"}
                  variant={portfolio.visibility === "public" ? "success" : "secondary"}
                />
                <div className="small mt-2">
                  {portfolio.visibility === "public" ? (
                    <Link to={`/p/${portfolio.slug}`} target="_blank" rel="noreferrer">
                      /p/{portfolio.slug} <i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link to="/portfolio">Kelola portofolio</Link>
                  )}
                </div>
              </>
            ) : (
              <Badge label="Belum dikonfigurasi" variant="secondary" />
            )}
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <StatCard icon="bi-lightning-charge-fill" tone="indigo" label="Keterampilan" value={counts.skills} to="/skills" />
        <StatCard icon="bi-book-half" tone="teal" label="Aktivitas Belajar" value={counts.learningTotal} to="/learning" />
        <StatCard icon="bi-kanban-fill" tone="amber" label="Proyek" value={counts.projectsTotal} to="/projects" />
        <StatCard icon="bi-check2-circle" tone="green" label="Proyek Selesai" value={counts.projectsCompleted} to="/projects" />
        <StatCard icon="bi-list-task" tone="rose" label="Tugas Aktif" value={counts.tasksOpen} to="/projects" />
        <StatCard icon="bi-mortarboard-fill" tone="slate" label="Pendidikan" value={counts.educations} to="/education" />
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h6 fw-bold mb-0">Aktivitas Belajar per Status</h3>
                <Link to="/learning" className="small">
                  Lihat semua
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-2">
                {LEARNING_STATUS_ORDER.map((status) => (
                  <div key={status} className="status-pill border rounded-3 px-3 py-2 d-flex align-items-center gap-2">
                    <StatusBadge status={status} />
                    <span className="fw-bold">{counts.learningByStatus[status] ?? 0}</span>
                  </div>
                ))}
              </div>

              <hr className="my-4" />

              <h3 className="h6 fw-bold mb-3">Aktivitas Belajar Terbaru</h3>
              {data.recentLearning.length === 0 ? (
                <EmptyState
                  icon="bi-book"
                  title="Belum ada aktivitas belajar"
                  description="Mulai catat aktivitas belajar pertama Anda."
                  action={
                    <Link to="/learning" className="btn btn-sm btn-outline-primary">
                      Tambah aktivitas
                    </Link>
                  }
                />
              ) : (
                <ul className="list-unstyled mb-0">
                  {data.recentLearning.map((item) => (
                    <li key={item.id} className="recent-item">
                      <div className="min-w-0">
                        <Link to={`/learning/${item.id}`} className="fw-semibold d-block text-truncate">
                          {item.title}
                        </Link>
                        <div className="small text-muted">
                          {item.category} · {formatDateTime(item.updatedAt)}
                        </div>
                      </div>
                      <StatusBadge status={item.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h6 fw-bold mb-0">Status Proyek</h3>
                <Link to="/projects" className="small">
                  Lihat semua
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-2 mb-4">
                {["Planned", "In Progress", "Paused", "Completed", "Archived"].map((status) => (
                  <div key={status} className="status-pill border rounded-3 px-3 py-2 d-flex align-items-center gap-2">
                    <StatusBadge status={status} />
                    <span className="fw-bold">{counts.projectsByStatus[status] ?? 0}</span>
                  </div>
                ))}
              </div>

              <hr className="my-4" />

              <h3 className="h6 fw-bold mb-3">Proyek Terbaru</h3>
              {data.recentProjects.length === 0 ? (
                <EmptyState
                  icon="bi-kanban"
                  title="Belum ada proyek"
                  description="Tambahkan proyek yang sedang atau sudah Anda kerjakan."
                  action={
                    <Link to="/projects" className="btn btn-sm btn-outline-primary">
                      Tambah proyek
                    </Link>
                  }
                />
              ) : (
                <ul className="list-unstyled mb-0">
                  {data.recentProjects.map((item) => (
                    <li key={item.id} className="recent-item">
                      <div className="min-w-0">
                        <Link to={`/projects/${item.id}`} className="fw-semibold d-block text-truncate">
                          {item.name}
                        </Link>
                        <div className="small text-muted">{formatDateTime(item.updatedAt)}</div>
                      </div>
                      <StatusBadge status={item.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 mt-4">
        <div className="card-body">
          <h3 className="h6 fw-bold mb-3">Akses Cepat</h3>
          <div className="row g-2">
            {[
              { to: "/profile", label: "Atur profil profesional", icon: "bi-person-fill" },
              { to: "/skills", label: "Kelola keterampilan", icon: "bi-lightning-charge-fill" },
              { to: "/experience", label: "Catat pengalaman", icon: "bi-briefcase-fill" },
              { to: "/portfolio", label: "Susun portofolio", icon: "bi-window-stack" },
            ].map((item) => (
              <div key={item.to} className="col-sm-6 col-xl-3">
                <Link to={item.to} className="quick-link">
                  <i className={`bi ${item.icon}`} aria-hidden="true" />
                  <span>{item.label}</span>
                  <i className="bi bi-arrow-right ms-auto" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({
  icon,
  tone,
  label,
  value,
  to,
}: {
  icon: string;
  tone: string;
  label: string;
  value: number;
  to: string;
}) {
  return (
    <div className="col-sm-6 col-xl-4">
      <Link to={to} className="card border-0 stat-card h-100 text-decoration-none">
        <div className="card-body d-flex align-items-center gap-3">
          <span className={`stat-icon tone-${tone}`}>
            <i className={`bi ${icon}`} aria-hidden="true" />
          </span>
          <div>
            <div className="stat-value">{value}</div>
            <div className="text-muted small">{label}</div>
          </div>
        </div>
      </Link>
    </div>
  );
}
