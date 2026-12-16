import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { LevelBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { FormModal } from "../components/FormModal";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { skillsApi } from "../services/endpoints";
import { SKILL_LEVELS, type Skill, type SkillInput } from "../types";
import { dateInputValue, formatDate, toNullable } from "../utils/format";

interface SkillFormState {
  name: string;
  category: string;
  level: string;
  startedAt: string;
  description: string;
  notes: string;
}

const EMPTY_FORM: SkillFormState = {
  name: "",
  category: "",
  level: "Beginner",
  startedAt: "",
  description: "",
  notes: "",
};

const FORM_ID = "skill-form";

export function SkillsPage() {
  const toast = useToast();
  const load = useCallback(() => skillsApi.list(), []);
  const { data, loading, error, reload } = useApi(load);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Skill | null>(null);
  const [form, setForm] = useState<SkillFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Skill | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      setForm({
        name: editing.name,
        category: editing.category ?? "",
        level: editing.level,
        startedAt: dateInputValue(editing.startedAt),
        description: editing.description ?? "",
        notes: editing.notes ?? "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setFormError(null);
  }, [modalOpen, editing]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (skill: Skill) => {
    setEditing(skill);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload: SkillInput = {
      name: form.name.trim(),
      category: toNullable(form.category),
      level: form.level,
      startedAt: toNullable(form.startedAt),
      description: toNullable(form.description),
      notes: toNullable(form.notes),
    };
    if (!payload.name) {
      setFormError("Nama keterampilan wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await skillsApi.update(editing.id, payload);
        toast("Keterampilan berhasil diperbarui.");
      } else {
        await skillsApi.create(payload);
        toast("Keterampilan berhasil ditambahkan.");
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await skillsApi.remove(deleting.id);
      toast("Keterampilan berhasil dihapus.");
      setDeleting(null);
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Skills"
        subtitle="Katalog keterampilan yang Anda miliki beserta tingkat kemampuannya."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Keterampilan
          </button>
        }
      />

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat keterampilan..." /> : null}

      {data && data.length === 0 ? (
        <div className="card border-0">
          <EmptyState
            icon="bi-lightning-charge"
            title="Belum ada keterampilan"
            description="Tambahkan keterampilan agar bisa dihubungkan dengan aktivitas belajar dan proyek."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                Tambah Keterampilan
              </button>
            }
          />
        </div>
      ) : null}

      {data && data.length > 0 ? (
        <div className="card border-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Keterampilan</th>
                  <th>Kategori</th>
                  <th>Tingkat</th>
                  <th>Mulai Dipelajari</th>
                  <th className="text-end">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((skill) => (
                  <tr key={skill.id}>
                    <td>
                      <div className="fw-semibold">{skill.name}</div>
                      {skill.description ? (
                        <div className="small text-muted skill-desc">{skill.description}</div>
                      ) : null}
                    </td>
                    <td>
                      {skill.category ? (
                        <span className="badge text-bg-light border">{skill.category}</span>
                      ) : (
                        <span className="text-muted small">—</span>
                      )}
                    </td>
                    <td>
                      <LevelBadge level={skill.level} />
                    </td>
                    <td className="text-nowrap small text-muted">{formatDate(skill.startedAt)}</td>
                    <td className="text-end text-nowrap">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary me-1"
                        onClick={() => openEdit(skill)}
                      >
                        <i className="bi bi-pencil me-1" aria-hidden="true" /> Ubah
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeleting(skill)}
                      >
                        <i className="bi bi-trash me-1" aria-hidden="true" /> Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <FormModal
        open={modalOpen}
        title={editing ? "Ubah Keterampilan" : "Tambah Keterampilan"}
        formId={FORM_ID}
        onClose={() => setModalOpen(false)}
        onSubmit={(event) => void handleSubmit(event)}
        busy={saving}
        error={formError}
      >
        <div className="row g-3">
          <div className="col-md-7">
            <label htmlFor="skill-name" className="form-label">
              Nama keterampilan <span className="text-danger">*</span>
            </label>
            <input
              id="skill-name"
              className="form-control"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              maxLength={100}
              required
            />
          </div>
          <div className="col-md-5">
            <label htmlFor="skill-category" className="form-label">
              Kategori
            </label>
            <input
              id="skill-category"
              className="form-control"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              maxLength={100}
              placeholder="Programming, Database, ..."
            />
          </div>
          <div className="col-md-5">
            <label htmlFor="skill-level" className="form-label">
              Tingkat kemampuan
            </label>
            <select
              id="skill-level"
              className="form-select"
              value={form.level}
              onChange={(event) => setForm({ ...form, level: event.target.value })}
            >
              {SKILL_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-7">
            <label htmlFor="skill-started" className="form-label">
              Mulai dipelajari (jika diketahui)
            </label>
            <input
              id="skill-started"
              type="date"
              className="form-control"
              value={form.startedAt}
              onChange={(event) => setForm({ ...form, startedAt: event.target.value })}
            />
          </div>
          <div className="col-12">
            <label htmlFor="skill-description" className="form-label">
              Deskripsi
            </label>
            <textarea
              id="skill-description"
              className="form-control"
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={2000}
            />
          </div>
          <div className="col-12">
            <label htmlFor="skill-notes" className="form-label">
              Catatan
            </label>
            <textarea
              id="skill-notes"
              className="form-control"
              rows={3}
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              maxLength={5000}
              placeholder="Rencana pengembangan, referensi, atau hal lain."
            />
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        open={deleting !== null}
        title="Hapus Keterampilan"
        message={
          deleting
            ? `Hapus keterampilan "${deleting.name}"? Relasi dengan aktivitas belajar, proyek, dan portofolio juga akan dilepas.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
