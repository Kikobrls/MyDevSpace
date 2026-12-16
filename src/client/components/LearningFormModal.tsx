import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { learningApi } from "../services/endpoints";
import {
  LEARNING_CATEGORIES,
  LEARNING_STATUSES,
  type LearningActivity,
  type LearningDetail,
  type LearningInput,
  type Skill,
} from "../types";
import { dateInputValue, toNullable } from "../utils/format";
import { FormModal } from "./FormModal";
import { SkillChecklist } from "./SkillChecklist";

interface LearningFormState {
  title: string;
  description: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  startDate: string;
  targetDate: string;
  completedDate: string;
  status: string;
  skillIds: number[];
}

const EMPTY_FORM: LearningFormState = {
  title: "",
  description: "",
  category: "Programming",
  sourceName: "",
  sourceUrl: "",
  startDate: "",
  targetDate: "",
  completedDate: "",
  status: "Planned",
  skillIds: [],
};

const FORM_ID = "learning-form";

interface LearningFormModalProps {
  open: boolean;
  editing: LearningActivity | LearningDetail | null;
  skills: Skill[];
  onClose: () => void;
  onSaved: (detail: LearningDetail) => void;
}

export function LearningFormModal({
  open,
  editing,
  skills,
  onClose,
  onSaved,
}: LearningFormModalProps) {
  const toast = useToast();
  const [form, setForm] = useState<LearningFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        title: editing.title,
        description: editing.description ?? "",
        category: editing.category,
        sourceName: editing.sourceName ?? "",
        sourceUrl: editing.sourceUrl ?? "",
        startDate: dateInputValue(editing.startDate),
        targetDate: dateInputValue(editing.targetDate),
        completedDate: dateInputValue(editing.completedDate),
        status: editing.status,
        skillIds: editing.skills.map((skill) => skill.id),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setFormError(null);
  }, [open, editing]);

  const update = <K extends keyof LearningFormState>(key: K, value: LearningFormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload: LearningInput = {
      title: form.title.trim(),
      description: toNullable(form.description),
      category: form.category,
      sourceName: toNullable(form.sourceName),
      sourceUrl: toNullable(form.sourceUrl),
      startDate: toNullable(form.startDate),
      targetDate: toNullable(form.targetDate),
      completedDate: toNullable(form.completedDate),
      status: form.status,
      skillIds: form.skillIds,
    };
    if (!payload.title) {
      setFormError("Judul aktivitas wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const saved = editing
        ? await learningApi.update(editing.id, payload)
        : await learningApi.create(payload);
      toast(editing ? "Aktivitas belajar berhasil diperbarui." : "Aktivitas belajar berhasil ditambahkan.");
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
      title={editing ? "Ubah Aktivitas Belajar" : "Tambah Aktivitas Belajar"}
      formId={FORM_ID}
      onClose={onClose}
      onSubmit={(event) => void handleSubmit(event)}
      busy={saving}
      error={formError}
      size="lg"
    >
      <div className="row g-3">
        <div className="col-12">
          <label htmlFor="learning-title" className="form-label">
            Judul aktivitas <span className="text-danger">*</span>
          </label>
          <input
            id="learning-title"
            className="form-control"
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            maxLength={200}
            required
            placeholder="Contoh: Belajar Fundamental React dan TypeScript"
          />
        </div>
        <div className="col-12">
          <label htmlFor="learning-description" className="form-label">
            Deskripsi
          </label>
          <textarea
            id="learning-description"
            className="form-control"
            rows={3}
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            maxLength={5000}
            placeholder="Apa yang ingin dipelajari dan bagaimana rencananya?"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="learning-category" className="form-label">
            Kategori
          </label>
          <select
            id="learning-category"
            className="form-select"
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
          >
            {LEARNING_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label htmlFor="learning-status" className="form-label">
            Status
          </label>
          <select
            id="learning-status"
            className="form-select"
            value={form.status}
            onChange={(event) => update("status", event.target.value)}
          >
            {LEARNING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label htmlFor="learning-source-name" className="form-label">
            Nama sumber pembelajaran
          </label>
          <input
            id="learning-source-name"
            className="form-control"
            value={form.sourceName}
            onChange={(event) => update("sourceName", event.target.value)}
            maxLength={200}
            placeholder="Dokumentasi resmi, buku, kursus, video..."
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="learning-source-url" className="form-label">
            URL sumber pembelajaran
          </label>
          <input
            id="learning-source-url"
            type="url"
            className="form-control"
            value={form.sourceUrl}
            onChange={(event) => update("sourceUrl", event.target.value)}
            maxLength={500}
            placeholder="https://..."
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="learning-start" className="form-label">
            Tanggal mulai
          </label>
          <input
            id="learning-start"
            type="date"
            className="form-control"
            value={form.startDate}
            onChange={(event) => update("startDate", event.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="learning-target" className="form-label">
            Target penyelesaian
          </label>
          <input
            id="learning-target"
            type="date"
            className="form-control"
            value={form.targetDate}
            onChange={(event) => update("targetDate", event.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="learning-completed" className="form-label">
            Tanggal selesai
          </label>
          <input
            id="learning-completed"
            type="date"
            className="form-control"
            value={form.completedDate}
            onChange={(event) => update("completedDate", event.target.value)}
          />
          <div className="form-text">Terisi otomatis jika status Completed dan dikosongkan.</div>
        </div>
        <div className="col-12">
          <div className="form-label">Keterampilan terkait</div>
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
