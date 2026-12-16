import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { FormModal } from "../components/FormModal";
import { Loading } from "../components/Loading";
import { ProjectFormModal } from "../components/ProjectFormModal";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { filesApi, projectApi, skillsApi } from "../services/endpoints";
import {
  RESOURCE_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type DocumentationInput,
  type ProjectDocumentation,
  type ProjectResource,
  type ProjectTask,
  type ResourceInput,
  type TaskInput,
} from "../types";
import { dateInputValue, formatDate, formatDateTime, formatRange, toNullable } from "../utils/format";

const TASK_FORM_ID = "task-form";
const RESOURCE_FORM_ID = "resource-form";

interface TaskFormState {
  title: string;
  description: string;
  priority: string;
  status: string;
  deadline: string;
}

const EMPTY_TASK_FORM: TaskFormState = {
  title: "",
  description: "",
  priority: "Medium",
  status: "Todo",
  deadline: "",
};

interface ResourceFormState {
  type: string;
  title: string;
  url: string;
  description: string;
  fileKey: string;
}

const EMPTY_RESOURCE_FORM: ResourceFormState = {
  type: RESOURCE_TYPES[0],
  title: "",
  url: "",
  description: "",
  fileKey: "",
};

interface DocumentationFormState {
  problemStatement: string;
  solution: string;
  challenges: string;
  results: string;
  lessonsLearned: string;
}

const EMPTY_DOCUMENTATION_FORM: DocumentationFormState = {
  problemStatement: "",
  solution: "",
  challenges: "",
  results: "",
  lessonsLearned: "",
};

function BackToProjects() {
  return (
    <Link to="/projects" className="small text-decoration-none d-inline-flex align-items-center gap-1">
      <i className="bi bi-arrow-left" aria-hidden="true" />
      Kembali ke Projects
    </Link>
  );
}

export function ProjectDetailPage() {
  const { id: idParam } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const id = Number(idParam);
  const validId = Number.isInteger(id) && id > 0;

  const load = useCallback(
    () => (validId ? projectApi.get(id) : Promise.reject(new Error("ID proyek tidak valid."))),
    [id, validId],
  );
  const { data, loading, error, reload, setData } = useApi(load);
  const loadSkills = useCallback(() => skillsApi.list(), []);
  const { data: skills } = useApi(loadSkills);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Task state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [taskForm, setTaskForm] = useState<TaskFormState>(EMPTY_TASK_FORM);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [taskSaving, setTaskSaving] = useState(false);
  const [deletingTask, setDeletingTask] = useState<ProjectTask | null>(null);
  const [taskDeleteBusy, setTaskDeleteBusy] = useState(false);
  const [taskUpdatingId, setTaskUpdatingId] = useState<number | null>(null);

  useEffect(() => {
    if (!taskModalOpen) return;
    if (editingTask) {
      setTaskForm({
        title: editingTask.title,
        description: editingTask.description ?? "",
        priority: editingTask.priority,
        status: editingTask.status,
        deadline: dateInputValue(editingTask.deadline),
      });
    } else {
      setTaskForm(EMPTY_TASK_FORM);
    }
    setTaskError(null);
  }, [taskModalOpen, editingTask]);

  const openCreateTask = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: ProjectTask) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setTaskError(null);
    const payload: TaskInput = {
      title: taskForm.title.trim(),
      description: toNullable(taskForm.description),
      priority: taskForm.priority,
      status: taskForm.status,
      deadline: toNullable(taskForm.deadline),
    };
    if (!payload.title) {
      setTaskError("Judul tugas wajib diisi.");
      return;
    }
    setTaskSaving(true);
    try {
      if (editingTask) {
        await projectApi.updateTask(data.id, editingTask.id, payload);
        toast("Tugas berhasil diperbarui.");
      } else {
        await projectApi.createTask(data.id, payload);
        toast("Tugas berhasil ditambahkan.");
      }
      setTaskModalOpen(false);
      reload();
    } catch (err) {
      setTaskError(getErrorMessage(err));
    } finally {
      setTaskSaving(false);
    }
  };

  const handleTaskStatusChange = async (task: ProjectTask, status: string) => {
    if (!data) return;
    setTaskUpdatingId(task.id);
    try {
      await projectApi.updateTask(data.id, task.id, { status });
      toast(`Status tugas diubah menjadi ${status}.`);
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setTaskUpdatingId(null);
    }
  };

  const handleDeleteTask = async () => {
    if (!data || !deletingTask) return;
    setTaskDeleteBusy(true);
    try {
      await projectApi.removeTask(data.id, deletingTask.id);
      toast("Tugas berhasil dihapus.");
      setDeletingTask(null);
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setTaskDeleteBusy(false);
    }
  };

  // Documentation state
  const [docForm, setDocForm] = useState<DocumentationFormState>(EMPTY_DOCUMENTATION_FORM);
  const [docError, setDocError] = useState<string | null>(null);
  const [docSaving, setDocSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const documentation = data.documentation;
    setDocForm({
      problemStatement: documentation?.problemStatement ?? "",
      solution: documentation?.solution ?? "",
      challenges: documentation?.challenges ?? "",
      results: documentation?.results ?? "",
      lessonsLearned: documentation?.lessonsLearned ?? "",
    });
    setDocError(null);
    // Keyed on id/documentation so task edits do not wipe unsaved documentation text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id, data?.documentation]);

  const updateDoc = (key: keyof DocumentationFormState, value: string) => {
    setDocForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSaveDocumentation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setDocError(null);
    setDocSaving(true);
    try {
      const payload: DocumentationInput = {
        problemStatement: toNullable(docForm.problemStatement),
        solution: toNullable(docForm.solution),
        challenges: toNullable(docForm.challenges),
        results: toNullable(docForm.results),
        lessonsLearned: toNullable(docForm.lessonsLearned),
      };
      const saved = await projectApi.saveDocumentation(data.id, payload);
      if (saved) setData({ ...data, documentation: saved });
      toast("Dokumentasi proyek berhasil disimpan.");
    } catch (err) {
      setDocError(getErrorMessage(err));
    } finally {
      setDocSaving(false);
    }
  };

  // Resource state
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ProjectResource | null>(null);
  const [resourceForm, setResourceForm] = useState<ResourceFormState>(EMPTY_RESOURCE_FORM);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceSaving, setResourceSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingResource, setDeletingResource] = useState<ProjectResource | null>(null);
  const [resourceDeleteBusy, setResourceDeleteBusy] = useState(false);

  useEffect(() => {
    if (!resourceModalOpen) return;
    if (editingResource) {
      setResourceForm({
        type: editingResource.type,
        title: editingResource.title ?? "",
        url: editingResource.url ?? "",
        description: editingResource.description ?? "",
        fileKey: editingResource.fileKey ?? "",
      });
    } else {
      setResourceForm(EMPTY_RESOURCE_FORM);
    }
    setResourceError(null);
  }, [resourceModalOpen, editingResource]);

  const openCreateResource = () => {
    setEditingResource(null);
    setResourceModalOpen(true);
  };

  const openEditResource = (resource: ProjectResource) => {
    setEditingResource(resource);
    setResourceModalOpen(true);
  };

  const handleResourceUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setResourceError(null);
    setUploading(true);
    try {
      const uploaded = await filesApi.upload(file);
      setResourceForm((previous) => ({ ...previous, fileKey: uploaded.key }));
      toast("File berhasil diunggah.");
    } catch (err) {
      setResourceError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSaveResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setResourceError(null);
    const isFile = resourceForm.type === "File";
    const payload: ResourceInput = {
      type: resourceForm.type,
      title: toNullable(resourceForm.title),
      url: isFile ? null : toNullable(resourceForm.url),
      description: toNullable(resourceForm.description),
      fileKey: isFile ? toNullable(resourceForm.fileKey) : null,
    };
    if (isFile && !payload.fileKey) {
      setResourceError("Unggah file atau isi file key terlebih dahulu.");
      return;
    }
    if (!isFile && !payload.url) {
      setResourceError("URL resource wajib diisi.");
      return;
    }
    setResourceSaving(true);
    try {
      if (editingResource) {
        await projectApi.updateResource(data.id, editingResource.id, payload);
        toast("Resource berhasil diperbarui.");
      } else {
        await projectApi.createResource(data.id, payload);
        toast("Resource berhasil ditambahkan.");
      }
      setResourceModalOpen(false);
      reload();
    } catch (err) {
      setResourceError(getErrorMessage(err));
    } finally {
      setResourceSaving(false);
    }
  };

  const handleDeleteResource = async () => {
    if (!data || !deletingResource) return;
    setResourceDeleteBusy(true);
    try {
      await projectApi.removeResource(data.id, deletingResource.id);
      toast("Resource berhasil dihapus.");
      setDeletingResource(null);
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setResourceDeleteBusy(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!data) return;
    setDeleteBusy(true);
    try {
      await projectApi.remove(data.id);
      toast("Proyek berhasil dihapus.");
      navigate("/projects", { replace: true });
    } catch (err) {
      toast(getErrorMessage(err), "danger");
      setDeleteBusy(false);
    }
  };

  if (!validId) {
    return (
      <div>
        <BackToProjects />
        <div className="card border-0 mt-3">
          <EmptyState
            icon="bi-exclamation-circle"
            title="Proyek tidak ditemukan"
            description="ID proyek tidak valid."
            action={
              <Link to="/projects" className="btn btn-primary btn-sm">
                Kembali ke Projects
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div>
        <BackToProjects />
        <Loading label="Memuat detail proyek..." />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <BackToProjects />
        <div className="mt-3">
          <ErrorAlert message={error ?? "Proyek tidak ditemukan."} />
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={reload}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" /> Coba Lagi
          </button>
          <Link to="/projects" className="btn btn-light">
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const stats = data.taskStats;
  const percent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  const resourceIsFile = resourceForm.type === "File";
  const documentation: ProjectDocumentation | null = data.documentation;

  return (
    <div>
      <BackToProjects />

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mt-3 mb-4">
        <div className="min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <StatusBadge status={data.status} />
            <span className="badge text-bg-light border">{data.projectType}</span>
            {data.category ? (
              <span className="badge text-bg-light border">{data.category}</span>
            ) : null}
            {data.difficulty ? (
              <span className="badge text-bg-light border">{data.difficulty}</span>
            ) : null}
          </div>
          <h1 className="h3 fw-bold mb-1">{data.name}</h1>
          <p className="text-muted small mb-0">
            Terakhir diperbarui {formatDateTime(data.updatedAt)}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={() => setEditOpen(true)}>
            <i className="bi bi-pencil me-1" aria-hidden="true" /> Ubah Proyek
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => setDeleteOpen(true)}
          >
            <i className="bi bi-trash me-1" aria-hidden="true" /> Hapus
          </button>
        </div>
      </div>

      {error ? <ErrorAlert message={error} /> : null}

      <div className="row g-4 mb-4">
        <div className="col-xl-8">
          <div className="card border-0 h-100">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-3">Ringkasan Proyek</h2>
              {data.description ? (
                <p className="text-secondary pre-line">{data.description}</p>
              ) : (
                <p className="text-muted fst-italic">Belum ada deskripsi proyek.</p>
              )}

              {data.objective ? (
                <div className="mb-4">
                  <div className="small fw-bold text-uppercase text-muted letter-spaced mb-1">
                    Tujuan
                  </div>
                  <p className="text-secondary pre-line mb-0">{data.objective}</p>
                </div>
              ) : null}

              <div className="row g-3">
                <MetaItem icon="bi-calendar-event" label="Tanggal mulai" value={formatDate(data.startDate)} />
                <MetaItem icon="bi-flag" label="Target selesai" value={formatDate(data.targetDate)} />
                <MetaItem
                  icon="bi-check2-circle"
                  label="Tanggal selesai"
                  value={formatDate(data.completedDate)}
                />
                <MetaItem
                  icon="bi-clock-history"
                  label="Rentang proyek"
                  value={formatRange(data.startDate, data.completedDate, "Sekarang")}
                />
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2 mt-4">
                {data.repositoryUrl ? (
                  <a
                    href={data.repositoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-secondary"
                  >
                    <i className="bi bi-github me-1" aria-hidden="true" /> Repository
                  </a>
                ) : null}
                {data.demoUrl ? (
                  <a
                    href={data.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-secondary"
                  >
                    <i className="bi bi-box-arrow-up-right me-1" aria-hidden="true" /> Live Demo
                  </a>
                ) : null}
                {data.status !== "Completed" ? (
                  <span className="small text-muted">
                    <i className="bi bi-info-circle me-1" aria-hidden="true" />
                    Ubah status ke Completed agar proyek dapat dipilih di portofolio.
                  </span>
                ) : null}
              </div>

              <hr className="my-4" />
              <div className="small fw-bold text-uppercase text-muted letter-spaced mb-2">
                Teknologi &amp; Keterampilan
              </div>
              {data.skills.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {data.skills.map((skill) => (
                    <span key={skill.id} className="badge text-bg-primary-subtle border">
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="small text-muted">
                  Belum ada keterampilan yang dihubungkan. Ubah proyek untuk memilihnya.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-xl-4">
          <div className="card border-0 h-100">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-3">Progres Pengerjaan</h2>
              <div className="d-flex align-items-end justify-content-between mb-1">
                <span className="display-6 fw-bold">{percent}%</span>
                <span className="small text-muted">
                  {stats.done} dari {stats.total} tugas selesai
                </span>
              </div>
              <div
                className="progress mb-4"
                role="progressbar"
                aria-label="Progres tugas"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{ height: 10 }}
              >
                <div className="progress-bar bg-success" style={{ width: `${percent}%` }} />
              </div>
              <div className="row g-2 text-center">
                <div className="col-4">
                  <div className="summary-tile">
                    <div className="fs-5 fw-bold">{stats.todo}</div>
                    <div className="small text-muted">Todo</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="summary-tile">
                    <div className="fs-5 fw-bold text-primary">{stats.inProgress}</div>
                    <div className="small text-muted">Proses</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="summary-tile">
                    <div className="fs-5 fw-bold text-success">{stats.done}</div>
                    <div className="small text-muted">Selesai</div>
                  </div>
                </div>
              </div>
              <hr className="my-4" />
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Resource</span>
                <span className="fw-semibold">{data.resources.length} item</span>
              </div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Dokumentasi</span>
                <span className="fw-semibold">{documentation ? "Tersedia" : "Belum ada"}</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span className="text-muted">Dibuat</span>
                <span className="fw-semibold">{formatDateTime(data.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tasks */}
      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="h6 fw-bold mb-0">Tugas Proyek</h2>
              <p className="small text-muted mb-0">
                {stats.total} tugas · {stats.todo} todo · {stats.inProgress} in progress · {stats.done}{" "}
                done
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={openCreateTask}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Tugas
            </button>
          </div>

          {data.tasks.length === 0 ? (
            <EmptyState
              icon="bi-list-task"
              title="Belum ada tugas"
              description="Pecah proyek menjadi tugas-tugas kecil agar progres lebih mudah dipantau."
              action={
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={openCreateTask}>
                  Tambah Tugas Pertama
                </button>
              }
            />
          ) : (
            <div className="d-flex flex-column gap-2">
              {data.tasks.map((task) => (
                <article key={task.id} className="task-item">
                  <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
                    <div className="d-flex align-items-start gap-3 flex-grow-1 min-w-0">
                      <select
                        className="form-select form-select-sm task-status-select flex-shrink-0"
                        aria-label={`Status tugas ${task.title}`}
                        value={task.status}
                        disabled={taskUpdatingId === task.id}
                        onChange={(event) => void handleTaskStatusChange(task, event.target.value)}
                      >
                        {TASK_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <div className="min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <h3
                            className={`h6 fw-bold mb-0 ${
                              task.status === "Done" ? "text-decoration-line-through text-muted" : ""
                            }`}
                          >
                            {task.title}
                          </h3>
                          <PriorityBadge priority={task.priority} />
                        </div>
                        {task.description ? (
                          <p className="small text-secondary pre-line mb-1 mt-1">{task.description}</p>
                        ) : null}
                        <div className="d-flex flex-wrap gap-3 small text-muted">
                          {task.deadline ? (
                            <span>
                              <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                              Deadline {formatDate(task.deadline)}
                            </span>
                          ) : null}
                          {task.completedAt ? (
                            <span>
                              <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                              Selesai {formatDate(task.completedAt)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openEditTask(task)}
                        aria-label={`Ubah tugas ${task.title}`}
                      >
                        <i className="bi bi-pencil" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeletingTask(task)}
                        aria-label={`Hapus tugas ${task.title}`}
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Documentation */}
      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="h6 fw-bold mb-0">Dokumentasi Proyek</h2>
              <p className="small text-muted mb-0">
                Satu dokumentasi utama per proyek. Kosongkan bagian yang belum relevan.
              </p>
            </div>
            {documentation ? (
              <span className="small text-muted">
                Diperbarui {formatDateTime(documentation.updatedAt)}
              </span>
            ) : null}
          </div>

          <form onSubmit={(event) => void handleSaveDocumentation(event)}>
            {docError ? (
              <div className="alert alert-danger py-2" role="alert">
                {docError}
              </div>
            ) : null}
            <div className="row g-3">
              <div className="col-lg-6">
                <label htmlFor="doc-problem" className="form-label fw-semibold">
                  Problem Statement
                </label>
                <textarea
                  id="doc-problem"
                  className="form-control"
                  rows={4}
                  maxLength={10000}
                  value={docForm.problemStatement}
                  onChange={(event) => updateDoc("problemStatement", event.target.value)}
                  placeholder="Masalah atau kebutuhan yang melatarbelakangi proyek."
                />
              </div>
              <div className="col-lg-6">
                <label htmlFor="doc-solution" className="form-label fw-semibold">
                  Solution
                </label>
                <textarea
                  id="doc-solution"
                  className="form-control"
                  rows={4}
                  maxLength={10000}
                  value={docForm.solution}
                  onChange={(event) => updateDoc("solution", event.target.value)}
                  placeholder="Solusi yang dibangun dan pendekatan teknisnya."
                />
              </div>
              <div className="col-lg-4">
                <label htmlFor="doc-challenges" className="form-label fw-semibold">
                  Challenges
                </label>
                <textarea
                  id="doc-challenges"
                  className="form-control"
                  rows={3}
                  maxLength={10000}
                  value={docForm.challenges}
                  onChange={(event) => updateDoc("challenges", event.target.value)}
                  placeholder="Kendala yang dihadapi."
                />
              </div>
              <div className="col-lg-4">
                <label htmlFor="doc-results" className="form-label fw-semibold">
                  Results
                </label>
                <textarea
                  id="doc-results"
                  className="form-control"
                  rows={3}
                  maxLength={10000}
                  value={docForm.results}
                  onChange={(event) => updateDoc("results", event.target.value)}
                  placeholder="Hasil akhir dan dampak proyek."
                />
              </div>
              <div className="col-lg-4">
                <label htmlFor="doc-lessons" className="form-label fw-semibold">
                  Lessons Learned
                </label>
                <textarea
                  id="doc-lessons"
                  className="form-control"
                  rows={3}
                  maxLength={10000}
                  value={docForm.lessonsLearned}
                  onChange={(event) => updateDoc("lessonsLearned", event.target.value)}
                  placeholder="Pelajaran berharga dari proyek ini."
                />
              </div>
            </div>
            <div className="mt-3 d-flex justify-content-end">
              <button type="submit" className="btn btn-primary" disabled={docSaving}>
                {docSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check2 me-1" aria-hidden="true" /> Simpan Dokumentasi
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Resources */}
      <div className="card border-0">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="h6 fw-bold mb-0">Resource Proyek</h2>
              <p className="small text-muted mb-0">
                Referensi, screenshot, demo, dan file pendukung proyek.
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={openCreateResource}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Resource
            </button>
          </div>

          {data.resources.length === 0 ? (
            <EmptyState
              icon="bi-folder2-open"
              title="Belum ada resource"
              description="Simpan tautan repository, demo, screenshot, atau file pendukung lainnya."
              action={
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={openCreateResource}
                >
                  Tambah Resource Pertama
                </button>
              }
            />
          ) : (
            <div className="row g-3">
              {data.resources.map((resource) => (
                <div key={resource.id} className="col-md-6">
                  <div className="resource-item h-100">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="min-w-0">
                        <span className="badge text-bg-light border mb-1">{resource.type}</span>
                        <h3 className="h6 fw-bold mb-1">
                          {resource.title || resource.type}
                        </h3>
                        {resource.url ? (
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noreferrer"
                            className="small text-break d-inline-block"
                          >
                            {resource.url}
                            <i className="bi bi-box-arrow-up-right ms-1 small" aria-hidden="true" />
                          </a>
                        ) : null}
                        {resource.fileKey ? (
                          <a
                            href={`/api/files/${encodeURIComponent(resource.fileKey)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="small text-break d-inline-block"
                          >
                            <i className="bi bi-paperclip me-1" aria-hidden="true" />
                            {resource.fileKey}
                          </a>
                        ) : null}
                        {resource.description ? (
                          <p className="small text-secondary pre-line mt-2 mb-0">
                            {resource.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="d-flex gap-1 flex-shrink-0">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => openEditResource(resource)}
                          aria-label={`Ubah resource ${resource.title || resource.type}`}
                        >
                          <i className="bi bi-pencil" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setDeletingResource(resource)}
                          aria-label={`Hapus resource ${resource.title || resource.type}`}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ProjectFormModal
        open={editOpen}
        editing={data}
        skills={skills ?? []}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          reload();
        }}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Hapus Proyek"
        message={`Hapus proyek "${data.name}"? Seluruh tugas, dokumentasi, resource, dan relasi portofolio proyek ini ikut terhapus.`}
        busy={deleteBusy}
        onConfirm={() => void handleDeleteProject()}
        onCancel={() => setDeleteOpen(false)}
      />

      <FormModal
        open={taskModalOpen}
        title={editingTask ? "Ubah Tugas" : "Tambah Tugas"}
        formId={TASK_FORM_ID}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={(event) => void handleSaveTask(event)}
        busy={taskSaving}
        error={taskError}
      >
        <div className="row g-3">
          <div className="col-12">
            <label htmlFor="task-title" className="form-label">
              Judul tugas <span className="text-danger">*</span>
            </label>
            <input
              id="task-title"
              className="form-control"
              value={taskForm.title}
              onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
              maxLength={200}
              required
              autoFocus
            />
          </div>
          <div className="col-12">
            <label htmlFor="task-description" className="form-label">
              Deskripsi
            </label>
            <textarea
              id="task-description"
              className="form-control"
              rows={3}
              value={taskForm.description}
              onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
              maxLength={3000}
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="task-priority" className="form-label">
              Prioritas
            </label>
            <select
              id="task-priority"
              className="form-select"
              value={taskForm.priority}
              onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="task-status" className="form-label">
              Status
            </label>
            <select
              id="task-status"
              className="form-select"
              value={taskForm.status}
              onChange={(event) => setTaskForm({ ...taskForm, status: event.target.value })}
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="task-deadline" className="form-label">
              Deadline
            </label>
            <input
              id="task-deadline"
              type="date"
              className="form-control"
              value={taskForm.deadline}
              onChange={(event) => setTaskForm({ ...taskForm, deadline: event.target.value })}
            />
          </div>
        </div>
      </FormModal>

      <FormModal
        open={resourceModalOpen}
        title={editingResource ? "Ubah Resource" : "Tambah Resource"}
        formId={RESOURCE_FORM_ID}
        onClose={() => setResourceModalOpen(false)}
        onSubmit={(event) => void handleSaveResource(event)}
        busy={resourceSaving}
        error={resourceError}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="resource-type" className="form-label">
              Jenis resource
            </label>
            <select
              id="resource-type"
              className="form-select"
              value={resourceForm.type}
              onChange={(event) =>
                setResourceForm({ ...resourceForm, type: event.target.value })
              }
            >
              {RESOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label htmlFor="resource-title" className="form-label">
              Judul
            </label>
            <input
              id="resource-title"
              className="form-control"
              value={resourceForm.title}
              onChange={(event) =>
                setResourceForm({ ...resourceForm, title: event.target.value })
              }
              maxLength={200}
              placeholder="Opsional"
            />
          </div>
          {resourceIsFile ? (
            <>
              <div className="col-12">
                <label htmlFor="resource-file" className="form-label">
                  Unggah file <span className="text-danger">*</span>
                </label>
                <input
                  id="resource-file"
                  type="file"
                  className="form-control"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.md"
                  onChange={(event) => void handleResourceUpload(event)}
                  disabled={uploading}
                />
                <div className="form-text">
                  Gambar maks. 2 MB; dokumen (PDF/TXT/MD) maks. 5 MB. Membutuhkan penyimpanan file
                  yang aktif.
                </div>
              </div>
              <div className="col-12">
                <label htmlFor="resource-file-key" className="form-label">
                  File key
                </label>
                <input
                  id="resource-file-key"
                  className="form-control font-monospace"
                  value={resourceForm.fileKey}
                  onChange={(event) =>
                    setResourceForm({ ...resourceForm, fileKey: event.target.value })
                  }
                  maxLength={300}
                  placeholder={uploading ? "Mengunggah..." : "Terisi otomatis setelah unggah"}
                />
              </div>
            </>
          ) : (
            <div className="col-12">
              <label htmlFor="resource-url" className="form-label">
                URL resource <span className="text-danger">*</span>
              </label>
              <input
                id="resource-url"
                type="url"
                className="form-control"
                value={resourceForm.url}
                onChange={(event) => setResourceForm({ ...resourceForm, url: event.target.value })}
                maxLength={500}
                placeholder="https://..."
                required
              />
            </div>
          )}
          <div className="col-12">
            <label htmlFor="resource-description" className="form-label">
              Deskripsi
            </label>
            <textarea
              id="resource-description"
              className="form-control"
              rows={2}
              value={resourceForm.description}
              onChange={(event) =>
                setResourceForm({ ...resourceForm, description: event.target.value })
              }
              maxLength={2000}
            />
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        open={deletingTask !== null}
        title="Hapus Tugas"
        message={deletingTask ? `Hapus tugas "${deletingTask.title}"?` : ""}
        busy={taskDeleteBusy}
        onConfirm={() => void handleDeleteTask()}
        onCancel={() => setDeletingTask(null)}
      />

      <ConfirmModal
        open={deletingResource !== null}
        title="Hapus Resource"
        message={
          deletingResource
            ? `Hapus resource "${deletingResource.title || deletingResource.type}"?`
            : ""
        }
        busy={resourceDeleteBusy}
        onConfirm={() => void handleDeleteResource()}
        onCancel={() => setDeletingResource(null)}
      />
    </div>
  );
}

function MetaItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="col-sm-6 col-lg-3">
      <div className="d-flex align-items-center gap-2">
        <span className="info-icon">
          <i className={`bi ${icon}`} aria-hidden="true" />
        </span>
        <div>
          <div className="small text-muted">{label}</div>
          <div className="fw-semibold small">{value}</div>
        </div>
      </div>
    </div>
  );
}
