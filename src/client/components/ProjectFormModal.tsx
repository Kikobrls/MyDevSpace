import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { projectApi } from "../services/endpoints";
import {
  DIFFICULTY_LEVELS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type Project,
  type ProjectDetail,
  type ProjectInput,
  type Skill,
} from "../types";
import { dateInputValue, toNullable } from "../utils/format";
import { FormModal } from "./FormModal";
import { SkillChecklist } from "./SkillChecklist";

interface ProjectFormState {
  name: string;
  description: string;
  objective: string;
  category: string;
  projectType: string;
  difficulty: string;
  status: string;
  startDate: string;
  targetDate: string;
  completedDate: string;
  repositoryUrl: string;
  demoUrl: string;
  skillIds: number[];
}

const EMPTY_FORM: ProjectFormState = {
  name: "",
  description: "",
  objective: "",
  category: "",
  projectType: "Personal",
  difficulty: "",
  status: "Planned",
  startDate: "",
  targetDate: "",
  completedDate: "",
  repositoryUrl: "",
  demoUrl: "",
  skillIds: [],
};

const FORM_ID = "project-form";

interface ProjectFormModalProps {
  open: boolean;
  editing: Project | ProjectDetail | null;
  skills: Skill[];
  onClose: () => void;
  onSaved: (detail: ProjectDetail) => void;
}

export function ProjectFormModal({
  open,
  editing,
  skills,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const toast = useToast();
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: editing.name,
        description: editing.description ?? "",
        objective: editing.objective ?? "",
        category: editing.category ?? "",
        projectType: editing.projectType,
        difficulty: editing.difficulty ?? "",
        status: editing.status,
        startDate: dateInputValue(editing.startDate),
        targetDate: dateInputValue(editing.targetDate),
        completedDate: dateInputValue(editing.completedDate),
        repositoryUrl: editing.repositoryUrl ?? "",
        demoUrl: editing.demoUrl ?? "",
        skillIds: editing.skills.map((skill) => skill.id),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setFormError(null);
  }, [open, editing]);

  const update = <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload: ProjectInput = {
      name: form.name.trim(),
      description: toNullable(form.description),
      objective: toNullable(form.objective),
      category: toNullable(form.category),
      projectType: form.projectType,
      difficulty: toNullable(form.difficulty),
      status: form.status,
      startDate: toNullable(form.startDate),
      targetDate: toNullable(form.targetDate),
      completedDate: toNullable(form.completedDate),
      repositoryUrl: toNullable(form.repositoryUrl),
      demoUrl: toNullable(form.demoUrl),
      skillIds: form.skillIds,
    };
    if (!payload.name) {
      setFormError("Nama proyek wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const saved = editing
        ? await projectApi.update(editing.id, payload)
        : await projectApi.create(payload);
      toast(editing ? "Proyek berhasil diperbarui." : "Proyek berhasil ditambahkan.");
      onSaved(saved);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormModal
      open={open}
      title={editing ? "Ubah Proyek" : "Tambah Proyek"}
      formId={FORM_ID}
      onClose={onClose}
      onSubmit={(event) => void handleSubmit(event)}
      busy={saving}
      error={formError}
      size="lg"
    >
      <div className="row g-3">
        <div className="col-md-8">
          <label htmlFor="project-name" className="form-label">
            Nama proyek <span className="text-danger">*</span>
          </label>
          <input
            id="project-name"
            className="form-control"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            maxLength={200}
            required
            placeholder="Contoh: MyDevSpace Personal Dashboard"
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="project-category" className="form-label">
            Kategori proyek
          </label>
          <input
            id="project-category"
            className="form-control"
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
            maxLength={100}
            placeholder="Web App, IoT, Data..."
          />
        </div>
        <div className="col-12">
          <label htmlFor="project-description" className="form-label">
            Deskripsi
          </label>
          <textarea
            id="project-description"
            className="form-control"
            rows={3}
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            maxLength={5000}
            placeholder="Ringkasan proyek yang dapat ditampilkan di portofolio."
          />
        </div>
        <div className="col-12">
          <label htmlFor="project-objective" className="form-label">
            Tujuan
          </label>
          <textarea
            id="project-objective"
            className="form-control"
            rows={2}
            value={form.objective}
            onChange={(event) => update("objective", event.target.value)}
            maxLength={3000}
            placeholder="Masalah yang ingin diselesaikan dan tujuan proyek."
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="project-type" className="form-label">
            Jenis proyek
          </label>
          <select
            id="project-type"
            className="form-select"
            value={form.projectType}
            onChange={(event) => update("projectType", event.target.value)}
          >
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label htmlFor="project-difficulty" className="form-label">
            Tingkat kesulitan
          </label>
          <select
            id="project-difficulty"
            className="form-select"
            value={form.difficulty}
            onChange={(event) => update("difficulty", event.target.value)}
          >
            <option value="">Belum ditentukan</option>
            {DIFFICULTY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label htmlFor="project-status" className="form-label">
            Status
          </label>
          <select
            id="project-status"
            className="form-select"
            value={form.status}
            onChange={(event) => update("status", event.target.value)}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <div className="form-text">Hanya status Completed yang bisa dipublikasikan.</div>
        </div>
        <div className="col-md-4">
          <label htmlFor="project-start" className="form-label">
            Tanggal mulai
          </label>
          <input
            id="project-start"
            type="date"
            className="form-control"
            value={form.startDate}
            onChange={(event) => update("startDate", event.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="project-target" className="form-label">
            Target penyelesaian
          </label>
          <input
            id="project-target"
            type="date"
            className="form-control"
            value={form.targetDate}
            onChange={(event) => update("targetDate", event.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="project-completed" className="form-label">
            Tanggal selesai
          </label>
          <input
            id="project-completed"
            type="date"
            className="form-control"
            value={form.completedDate}
            onChange={(event) => update("completedDate", event.target.value)}
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="project-repository" className="form-label">
            URL repository
          </label>
          <input
            id="project-repository"
            type="url"
            className="form-control"
            value={form.repositoryUrl}
            onChange={(event) => update("repositoryUrl", event.target.value)}
            maxLength={500}
            placeholder="https://github.com/username/proyek"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="project-demo" className="form-label">
            URL demo
          </label>
          <input
            id="project-demo"
            type="url"
            className="form-control"
            value={form.demoUrl}
            onChange={(event) => update("demoUrl", event.target.value)}
            maxLength={500}
            placeholder="https://proyek.contoh.com"
          />
        </div>
        <div className="col-12">
          <div className="form-label">Teknologi &amp; keterampilan</div>
          <SkillChecklist
            skills={skills}
            selected={form.skillIds}
            onChange={(ids) => update("skillIds", ids)}
          />
        </div>
      </div>
    </FormModal>
  );
}
