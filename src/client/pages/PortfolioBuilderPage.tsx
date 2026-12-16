import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Badge, StatusBadge } from "../components/Badges";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import {
  educationApi,
  experienceApi,
  portfolioApi,
  projectApi,
  skillsApi,
} from "../services/endpoints";
import {
  PORTFOLIO_SECTIONS,
  SLUG_PATTERN,
  type Education,
  type Experience,
  type Portfolio,
  type PortfolioInput,
  type PortfolioSection,
  type Project,
  type SelectionsInput,
  type Skill,
} from "../types";
import { formatDateTime, toNullable } from "../utils/format";

interface BuilderData {
  portfolio: Portfolio;
  skills: Skill[];
  educations: Education[];
  experiences: Experience[];
  projects: Project[];
}

const SECTION_META: Record<
  PortfolioSection,
  { label: string; description: string; icon: string }
> = {
  profile: {
    label: "Profil",
    description: "Nama, foto, bio, lokasi, dan tautan profesional.",
    icon: "bi-person-badge",
  },
  education: {
    label: "Pendidikan",
    description: "Riwayat pendidikan formal dan non-formal yang dipilih.",
    icon: "bi-mortarboard",
  },
  skills: {
    label: "Keterampilan",
    description: "Katalog keterampilan beserta tingkat kemampuan.",
    icon: "bi-lightning-charge",
  },
  experience: {
    label: "Pengalaman",
    description: "Pengalaman akademik, organisasi, dan profesional.",
    icon: "bi-briefcase",
  },
  projects: {
    label: "Proyek",
    description: "Proyek Completed yang dipilih beserta deskripsi khusus.",
    icon: "bi-kanban",
  },
};

interface SelectedProject {
  projectId: number;
  customDescription: string;
}

async function fetchAllProjects(): Promise<Project[]> {
  const items: Project[] = [];
  let page = 1;
  let totalPages: number;
  do {
    const result = await projectApi.list({ page, pageSize: 100 });
    items.push(...result.items);
    totalPages = result.totalPages;
    page += 1;
  } while (page <= totalPages && page <= 50);
  return items;
}

export function PortfolioBuilderPage() {
  const toast = useToast();

  const load = useCallback(async (): Promise<BuilderData> => {
    const [portfolio, skills, educations, experiences, projects] = await Promise.all([
      portfolioApi.get(),
      skillsApi.list(),
      educationApi.list(),
      experienceApi.list(),
      fetchAllProjects(),
    ]);
    return { portfolio, skills, educations, experiences, projects };
  }, []);

  const { data, loading, error, reload } = useApi(load);

  const [title, setTitle] = useState("");
  const [headline, setHeadline] = useState("");
  const [about, setAbout] = useState("");
  const [slug, setSlug] = useState("");
  const [sections, setSections] = useState<Record<PortfolioSection, boolean>>({
    profile: true,
    education: true,
    skills: true,
    experience: true,
    projects: true,
  });
  const [sectionOrder, setSectionOrder] = useState<PortfolioSection[]>([...PORTFOLIO_SECTIONS]);
  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [educationIds, setEducationIds] = useState<number[]>([]);
  const [experienceIds, setExperienceIds] = useState<number[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<SelectedProject[]>([]);
  const [projectToAdd, setProjectToAdd] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"save" | "publish" | "unpublish" | null>(null);

  useEffect(() => {
    if (!data) return;
    const portfolio = data.portfolio;
    setTitle(portfolio.title);
    setHeadline(portfolio.headline ?? "");
    setAbout(portfolio.about ?? "");
    setSlug(portfolio.slug);
    setSections({ ...portfolio.sections });
    setSectionOrder([...portfolio.sectionOrder]);
    setSkillIds([...portfolio.skillIds]);
    setEducationIds([...portfolio.educationIds]);
    setExperienceIds([...portfolio.experienceIds]);

    const completedIds = new Set(
      data.projects.filter((project) => project.status === "Completed").map((project) => project.id),
    );
    setSelectedProjects(
      [...portfolio.projects]
        .filter((item) => completedIds.has(item.projectId))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => ({
          projectId: item.projectId,
          customDescription: item.customDescription ?? "",
        })),
    );
    setProjectToAdd("");
    setFormError(null);
  }, [data]);

  const projectMap = useMemo(
    () => new Map((data?.projects ?? []).map((project) => [project.id, project])),
    [data?.projects],
  );

  const skillItems = useMemo(
    () =>
      (data?.skills ?? []).map((skill) => ({
        id: skill.id,
        label: skill.name,
        meta: skill.category ? `${skill.category} · ${skill.level}` : skill.level,
      })),
    [data?.skills],
  );

  const educationItems = useMemo(
    () =>
      (data?.educations ?? []).map((item) => ({
        id: item.id,
        label: item.institution,
        meta: `${item.level}${item.major ? ` · ${item.major}` : ""} · ${item.status}`,
      })),
    [data?.educations],
  );

  const experienceItems = useMemo(
    () =>
      (data?.experiences ?? []).map((item) => ({
        id: item.id,
        label: `${item.position} — ${item.organization}`,
        meta: `${item.type}${item.startDate ? ` · ${item.startDate.slice(0, 4)}` : ""}`,
      })),
    [data?.experiences],
  );

  const completedProjects = useMemo(
    () => (data?.projects ?? []).filter((project) => project.status === "Completed"),
    [data?.projects],
  );

  const availableProjects = useMemo(
    () =>
      completedProjects.filter(
        (project) => !selectedProjects.some((selected) => selected.projectId === project.id),
      ),
    [completedProjects, selectedProjects],
  );

  const busy = busyAction !== null;

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sectionOrder.length) return;
    const next = [...sectionOrder];
    const current = next[index];
    const swap = next[target];
    if (current === undefined || swap === undefined) return;
    next[index] = swap;
    next[target] = current;
    setSectionOrder(next);
  };

  const toggleSection = (section: PortfolioSection) => {
    setSections((previous) => ({ ...previous, [section]: !previous[section] }));
  };

  const addProject = () => {
    const projectId = Number(projectToAdd);
    if (!Number.isInteger(projectId) || projectId <= 0) return;
    if (selectedProjects.some((item) => item.projectId === projectId)) return;
    setSelectedProjects((previous) => [...previous, { projectId, customDescription: "" }]);
    setProjectToAdd("");
  };

  const moveProject = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedProjects.length) return;
    setSelectedProjects((previous) => {
      const next = [...previous];
      const current = next[index];
      const swap = next[target];
      if (!current || !swap) return previous;
      next[index] = swap;
      next[target] = current;
      return next;
    });
  };

  const removeProject = (projectId: number) => {
    setSelectedProjects((previous) => previous.filter((item) => item.projectId !== projectId));
  };

  const updateProjectDescription = (projectId: number, value: string) => {
    setSelectedProjects((previous) =>
      previous.map((item) =>
        item.projectId === projectId ? { ...item, customDescription: value } : item,
      ),
    );
  };

  const validate = (): string | null => {
    if (!title.trim()) return "Judul portofolio wajib diisi.";
    const cleanSlug = slug.trim().toLowerCase();
    if (cleanSlug.length < 3) return "Slug minimal 3 karakter.";
    if (cleanSlug.length > 60) return "Slug maksimal 60 karakter.";
    if (!SLUG_PATTERN.test(cleanSlug)) {
      return "Slug hanya boleh huruf kecil, angka, dan tanda hubung (contoh: portofolio-saya).";
    }
    return null;
  };

  const persist = async (): Promise<boolean> => {
    const validation = validate();
    if (validation) {
      setFormError(validation);
      return false;
    }
    setFormError(null);
    const base: PortfolioInput = {
      title: title.trim(),
      headline: toNullable(headline),
      about: toNullable(about),
      slug: slug.trim().toLowerCase(),
    };
    await portfolioApi.update(base);

    const selections: SelectionsInput = {
      sections,
      sectionOrder,
      skillIds,
      educationIds,
      experienceIds,
      projects: selectedProjects.map((item, index) => ({
        projectId: item.projectId,
        customDescription: toNullable(item.customDescription),
        sortOrder: index,
      })),
    };
    await portfolioApi.updateSelections(selections);
    return true;
  };

  const handleSave = async () => {
    setBusyAction("save");
    try {
      const ok = await persist();
      if (!ok) return;
      toast("Portofolio berhasil disimpan.");
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handlePublish = async () => {
    setBusyAction("publish");
    try {
      const ok = await persist();
      if (!ok) return;
      const published = await portfolioApi.publish();
      toast(`Portofolio berhasil dipublikasikan di /p/${published.slug}.`);
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnpublish = async () => {
    setBusyAction("unpublish");
    try {
      const ok = await persist();
      if (!ok) return;
      await portfolioApi.unpublish();
      toast("Portofolio dinonaktifkan dan kembali bersifat privat.");
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const publicUrl =
    data && typeof window !== "undefined"
      ? `${window.location.origin}/p/${data.portfolio.slug}`
      : "";

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast("URL portofolio berhasil disalin.");
    } catch {
      toast("Gagal menyalin URL. Salin langsung dari alamat di samping.", "danger");
    }
  };

  const saveButtons = (
    <div className="d-flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void handleSave()}>
        {busyAction === "save" ? (
          <>
            <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
            Menyimpan...
          </>
        ) : (
          <>
            <i className="bi bi-check2 me-1" aria-hidden="true" /> Simpan Semua
          </>
        )}
      </button>
      {data?.portfolio.visibility === "public" ? (
        <button
          type="button"
          className="btn btn-outline-danger"
          disabled={busy}
          onClick={() => void handleUnpublish()}
        >
          {busyAction === "unpublish" ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              Memproses...
            </>
          ) : (
            <>
              <i className="bi bi-eye-slash me-1" aria-hidden="true" /> Batalkan Publikasi
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-success"
          disabled={busy}
          onClick={() => void handlePublish()}
        >
          {busyAction === "publish" ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              Mempublikasikan...
            </>
          ) : (
            <>
              <i className="bi bi-globe2 me-1" aria-hidden="true" /> Publikasikan
            </>
          )}
        </button>
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Portfolio Builder"
        subtitle="Susun portofolio profesional dari profil, pendidikan, keterampilan, pengalaman, dan proyek Anda."
        actions={
          <Link
            to="/portfolio/preview"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline-primary"
          >
            <i className="bi bi-eye me-1" aria-hidden="true" /> Preview Portofolio
          </Link>
        }
      />

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat pengaturan portofolio..." /> : null}

      {data ? (
        <>
          <div className="card border-0 mb-4">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div className="min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <Badge
                      label={data.portfolio.visibility === "public" ? "Public" : "Private"}
                      variant={data.portfolio.visibility === "public" ? "success" : "secondary"}
                    />
                    {data.portfolio.publishedAt ? (
                      <span className="small text-muted">
                        Dipublikasikan {formatDateTime(data.portfolio.publishedAt)}
                      </span>
                    ) : (
                      <span className="small text-muted">Belum pernah dipublikasikan</span>
                    )}
                  </div>
                  {data.portfolio.visibility === "public" ? (
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <a
                        href={`/p/${data.portfolio.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="small text-break"
                      >
                        {publicUrl}
                      </a>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary py-0"
                        onClick={() => void handleCopyUrl()}
                      >
                        <i className="bi bi-clipboard me-1" aria-hidden="true" /> Salin
                      </button>
                    </div>
                  ) : (
                    <div className="small text-muted">
                      Portofolio masih privat. Publikasikan agar dapat diakses melalui{" "}
                      <code>/p/{data.portfolio.slug}</code>.
                    </div>
                  )}
                </div>
                {saveButtons}
              </div>
              {formError ? (
                <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
                  {formError}
                </div>
              ) : null}
            </div>
          </div>

          <div className="card border-0 mb-4">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-1">Informasi Portofolio</h2>
              <p className="small text-muted mb-3">
                Judul, headline, dan about tampil di bagian atas halaman portofolio.
              </p>
              <div className="row g-3">
                <div className="col-md-7">
                  <label htmlFor="portfolio-title" className="form-label">
                    Judul portofolio <span className="text-danger">*</span>
                  </label>
                  <input
                    id="portfolio-title"
                    className="form-control"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={150}
                    placeholder="Portofolio Nama Anda"
                  />
                </div>
                <div className="col-md-5">
                  <label htmlFor="portfolio-slug" className="form-label">
                    Slug URL <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">/p/</span>
                    <input
                      id="portfolio-slug"
                      className="form-control font-monospace"
                      value={slug}
                      onChange={(event) => setSlug(event.target.value.toLowerCase())}
                      minLength={3}
                      maxLength={60}
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      placeholder="nama-anda"
                    />
                  </div>
                  <div className="form-text">
                    Huruf kecil, angka, dan tanda hubung. Contoh: budi-santoso.
                  </div>
                </div>
                <div className="col-12">
                  <label htmlFor="portfolio-headline" className="form-label">
                    Headline
                  </label>
                  <input
                    id="portfolio-headline"
                    className="form-control"
                    value={headline}
                    onChange={(event) => setHeadline(event.target.value)}
                    maxLength={200}
                    placeholder="Full-stack Developer · Cloud Enthusiast"
                  />
                </div>
                <div className="col-12">
                  <label htmlFor="portfolio-about" className="form-label">
                    About
                  </label>
                  <textarea
                    id="portfolio-about"
                    className="form-control"
                    rows={4}
                    value={about}
                    onChange={(event) => setAbout(event.target.value)}
                    maxLength={5000}
                    placeholder="Ceritakan fokus karier, minat, dan nilai yang Anda bawa."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="card border-0 mb-4">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-1">Bagian &amp; Urutan Portofolio</h2>
              <p className="small text-muted mb-3">
                Aktifkan bagian yang ingin ditampilkan, lalu atur urutannya dengan tombol panah.
                Bagian yang tidak aktif tidak akan muncul di portofolio publik.
              </p>
              <div className="d-flex flex-column gap-2">
                {sectionOrder.map((section, index) => {
                  const meta = SECTION_META[section];
                  const enabled = sections[section];
                  return (
                    <div key={section} className="section-row">
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <span className="section-order-number">{index + 1}</span>
                        <span className="info-icon">
                          <i className={`bi ${meta.icon}`} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="fw-semibold">{meta.label}</div>
                          <div className="small text-muted">{meta.description}</div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <div className="form-check form-switch mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id={`section-toggle-${section}`}
                            checked={enabled}
                            onChange={() => toggleSection(section)}
                          />
                          <label className="form-check-label small" htmlFor={`section-toggle-${section}`}>
                            {enabled ? "Tampil" : "Sembunyi"}
                          </label>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          disabled={index === 0}
                          onClick={() => moveSection(index, -1)}
                          aria-label={`Naikkan bagian ${meta.label}`}
                        >
                          <i className="bi bi-arrow-up" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          disabled={index === sectionOrder.length - 1}
                          onClick={() => moveSection(index, 1)}
                          aria-label={`Turunkan bagian ${meta.label}`}
                        >
                          <i className="bi bi-arrow-down" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-xl-4">
              <SelectionCard
                title="Keterampilan Ditampilkan"
                description="Pilih keterampilan yang relevan dan atur urutannya."
              >
                <OrderedPicker
                  items={skillItems}
                  selected={skillIds}
                  onChange={setSkillIds}
                  addLabel="Pilih keterampilan..."
                  emptyText="Belum ada keterampilan yang dipilih."
                />
              </SelectionCard>
            </div>
            <div className="col-xl-4">
              <SelectionCard
                title="Pendidikan Ditampilkan"
                description="Pilih riwayat pendidikan yang ingin ditampilkan."
              >
                <OrderedPicker
                  items={educationItems}
                  selected={educationIds}
                  onChange={setEducationIds}
                  addLabel="Pilih pendidikan..."
                  emptyText="Belum ada pendidikan yang dipilih."
                />
              </SelectionCard>
            </div>
            <div className="col-xl-4">
              <SelectionCard
                title="Pengalaman Ditampilkan"
                description="Pilih pengalaman yang relevan untuk portofolio."
              >
                <OrderedPicker
                  items={experienceItems}
                  selected={experienceIds}
                  onChange={setExperienceIds}
                  addLabel="Pilih pengalaman..."
                  emptyText="Belum ada pengalaman yang dipilih."
                />
              </SelectionCard>
            </div>
          </div>

          <div className="card border-0 mb-4">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
                <div>
                  <h2 className="h6 fw-bold mb-1">Proyek yang Ditampilkan</h2>
                  <p className="small text-muted mb-0">
                    Hanya proyek berstatus <strong>Completed</strong> yang dapat dipilih. Atur
                    urutan proyek dan tambahkan deskripsi khusus bila diperlukan.
                  </p>
                </div>
                <span className="badge text-bg-light border">
                  {completedProjects.length} proyek Completed
                </span>
              </div>

              {selectedProjects.length === 0 ? (
                <EmptyState
                  icon="bi-kanban"
                  title="Belum ada proyek dipilih"
                  description={
                    completedProjects.length === 0
                      ? "Selesaikan minimal satu proyek hingga berstatus Completed agar dapat ditampilkan di portofolio."
                      : "Pilih proyek Completed dari daftar di bawah untuk ditampilkan."
                  }
                  action={
                    completedProjects.length === 0 ? (
                      <Link to="/projects" className="btn btn-sm btn-outline-primary">
                        Kelola Proyek
                      </Link>
                    ) : undefined
                  }
                />
              ) : (
                <div className="d-flex flex-column gap-3 mt-3">
                  {selectedProjects.map((item, index) => {
                    const project = projectMap.get(item.projectId);
                    return (
                      <div key={item.projectId} className="ordered-item ordered-item-lg flex-column align-items-stretch">
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                          <div className="min-w-0">
                            <div className="d-flex flex-wrap align-items-center gap-2">
                              <span className="fw-semibold">
                                {project?.name ?? `Proyek #${item.projectId}`}
                              </span>
                              <StatusBadge status={project?.status ?? "Completed"} />
                              {project?.projectType ? (
                                <span className="badge text-bg-light border">
                                  {project.projectType}
                                </span>
                              ) : null}
                            </div>
                            {project?.description ? (
                              <div className="small text-muted clamp-1 mt-1">
                                {project.description}
                              </div>
                            ) : null}
                          </div>
                          <div className="d-flex gap-1 flex-shrink-0">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              disabled={index === 0}
                              onClick={() => moveProject(index, -1)}
                              aria-label={`Naikkan proyek ${project?.name ?? item.projectId}`}
                            >
                              <i className="bi bi-arrow-up" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              disabled={index === selectedProjects.length - 1}
                              onClick={() => moveProject(index, 1)}
                              aria-label={`Turunkan proyek ${project?.name ?? item.projectId}`}
                            >
                              <i className="bi bi-arrow-down" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => removeProject(item.projectId)}
                              aria-label={`Hapus proyek ${project?.name ?? item.projectId} dari portofolio`}
                            >
                              <i className="bi bi-x-lg" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-2">
                          <label
                            htmlFor={`project-desc-${item.projectId}`}
                            className="form-label small fw-semibold mb-1"
                          >
                            Deskripsi khusus proyek (opsional)
                          </label>
                          <textarea
                            id={`project-desc-${item.projectId}`}
                            className="form-control form-control-sm"
                            rows={2}
                            maxLength={2000}
                            value={item.customDescription}
                            onChange={(event) =>
                              updateProjectDescription(item.projectId, event.target.value)
                            }
                            placeholder="Kosongkan untuk memakai deskripsi asli proyek."
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {availableProjects.length > 0 ? (
                <div className="d-flex flex-column flex-sm-row gap-2 mt-3">
                  <select
                    className="form-select"
                    aria-label="Pilih proyek Completed untuk ditambahkan"
                    value={
                      availableProjects.some((project) => String(project.id) === projectToAdd)
                        ? projectToAdd
                        : ""
                    }
                    onChange={(event) => setProjectToAdd(event.target.value)}
                  >
                    <option value="">Pilih proyek Completed...</option>
                    {availableProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                        {project.category ? ` · ${project.category}` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline-primary flex-shrink-0"
                    disabled={projectToAdd === ""}
                    onClick={addProject}
                  >
                    <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Proyek
                  </button>
                </div>
              ) : null}

              {completedProjects.length > 0 && availableProjects.length === 0 ? (
                <div className="small text-muted mt-3">
                  Semua proyek Completed sudah dipilih.
                </div>
              ) : null}
            </div>
          </div>

          <div className="card border-0">
            <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div className="small text-muted">
                Perubahan disimpan saat menekan Simpan Semua, Publikasikan, atau Batalkan Publikasi.
                {completedProjects.length > 0
                  ? ` ${selectedProjects.length} dari ${completedProjects.length} proyek Completed dipilih.`
                  : ""}
              </div>
              {saveButtons}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function SelectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="card border-0 h-100">
      <div className="card-body">
        <h2 className="h6 fw-bold mb-1">{title}</h2>
        <p className="small text-muted mb-3">{description}</p>
        {children}
      </div>
    </div>
  );
}

interface PickerItem {
  id: number;
  label: string;
  meta?: string;
}

function OrderedPicker({
  items,
  selected,
  onChange,
  addLabel,
  emptyText,
}: {
  items: PickerItem[];
  selected: number[];
  onChange: (ids: number[]) => void;
  addLabel: string;
  emptyText: string;
}) {
  const [toAdd, setToAdd] = useState("");

  const available = items.filter((item) => !selected.includes(item.id));
  const selectValue = available.some((item) => String(item.id) === toAdd) ? toAdd : "";

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selected.length) return;
    const next = [...selected];
    const current = next[index];
    const swap = next[target];
    if (current === undefined || swap === undefined) return;
    next[index] = swap;
    next[target] = current;
    onChange(next);
  };

  const add = () => {
    const id = Number(toAdd);
    if (!Number.isInteger(id) || id <= 0) return;
    if (selected.includes(id)) return;
    onChange([...selected, id]);
    setToAdd("");
  };

  return (
    <div>
      {selected.length === 0 ? (
        <div className="small text-muted mb-2">{emptyText}</div>
      ) : (
        <div className="d-flex flex-column gap-2 mb-2">
          {selected.map((id, index) => {
            const item = items.find((candidate) => candidate.id === id);
            return (
              <div key={id} className="ordered-item">
                <div className="min-w-0">
                  <div className="small fw-semibold text-truncate">
                    {item?.label ?? `Item #${id}`}
                  </div>
                  {item?.meta ? <div className="small text-muted text-truncate">{item.meta}</div> : null}
                </div>
                <div className="d-flex gap-1 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Naikkan ${item?.label ?? `item ${id}`}`}
                  >
                    <i className="bi bi-arrow-up" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={index === selected.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Turunkan ${item?.label ?? `item ${id}`}`}
                  >
                    <i className="bi bi-arrow-down" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => onChange(selected.filter((selectedId) => selectedId !== id))}
                    aria-label={`Hapus ${item?.label ?? `item ${id}`}`}
                  >
                    <i className="bi bi-x-lg" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {items.length === 0 ? (
        <div className="small text-muted">Belum ada data yang tersedia.</div>
      ) : available.length > 0 ? (
        <div className="d-flex gap-2">
          <select
            className="form-select form-select-sm"
            aria-label={addLabel}
            value={selectValue}
            onChange={(event) => setToAdd(event.target.value)}
          >
            <option value="">{addLabel}</option>
            {available.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
                {item.meta ? ` — ${item.meta}` : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary flex-shrink-0"
            disabled={selectValue === ""}
            onClick={add}
          >
            Tambah
          </button>
        </div>
      ) : (
        <div className="small text-muted">Semua item sudah dipilih.</div>
      )}
    </div>
  );
}
