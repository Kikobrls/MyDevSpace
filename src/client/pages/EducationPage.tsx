import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { FormModal } from "../components/FormModal";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { educationApi } from "../services/endpoints";
import {
  EDUCATION_LEVELS,
  EDUCATION_STATUSES,
  type Education,
  type EducationInput,
} from "../types";
import { formatDate, toNullable, toNumberOrNull } from "../utils/format";

interface EducationFormState {
  institution: string;
  level: string;
  major: string;
  startYear: string;
  endYear: string;
  status: string;
  description: string;
}

const EMPTY_FORM: EducationFormState = {
  institution: "",
  level: "S1",
  major: "",
  startYear: "",
  endYear: "",
  status: "On Going",
  description: "",
};

const FORM_ID = "education-form";

export function EducationPage() {
  const toast = useToast();
  const load = useCallback(() => educationApi.list(), []);
  const { data, loading, error, reload } = useApi(load);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Education | null>(null);
  const [form, setForm] = useState<EducationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Education | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      setForm({
        institution: editing.institution,
        level: editing.level,
        major: editing.major ?? "",
        startYear: editing.startYear !== null ? String(editing.startYear) : "",
        endYear: editing.endYear !== null ? String(editing.endYear) : "",
        status: editing.status,
        description: editing.description ?? "",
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

  const openEdit = (item: Education) => {
    setEditing(item);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload: EducationInput = {
      institution: form.institution.trim(),
      level: form.level,
      major: toNullable(form.major),
      startYear: toNumberOrNull(form.startYear),
      endYear: toNumberOrNull(form.endYear),
      status: form.status,
      description: toNullable(form.description),
    };
    if (!payload.institution) {
      setFormError("Nama institusi wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await educationApi.update(editing.id, payload);
        toast("Pendidikan berhasil diperbarui.");
      } else {
        await educationApi.create(payload);
        toast("Pendidikan berhasil ditambahkan.");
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
      await educationApi.remove(deleting.id);
      toast("Pendidikan berhasil dihapus.");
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
        title="Education"
        subtitle="Kelola riwayat pendidikan formal maupun non-formal."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Pendidikan
          </button>
        }
      />

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat pendidikan..." /> : null}

      {data && data.length === 0 ? (
        <div className="card border-0">
          <EmptyState
            icon="bi-mortarboard"
            title="Belum ada riwayat pendidikan"
            description="Tambahkan jenjang pendidikan yang pernah atau sedang Anda tempuh."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                Tambah Pendidikan
              </button>
            }
          />
        </div>
      ) : null}

      <div className="row g-3">
        {data?.map((item) => (
          <div key={item.id} className="col-md-6">
            <div className="card border-0 h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <h2 className="h6 fw-bold mb-1">{item.institution}</h2>
                    <div className="text-muted small">
                      {item.level}
                      {item.major ? ` · ${item.major}` : ""}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="small text-muted mb-2">
                  <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                  {item.startYear ?? "—"} – {item.endYear ?? "Sekarang"}
                </div>
                {item.description ? (
                  <p className="mb-3 small text-secondary pre-line">{item.description}</p>
                ) : null}
                <div className="d-flex gap-2">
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
              <div className="card-footer bg-transparent border-0 pt-0 small text-muted">
                Diperbarui {formatDate(item.updatedAt)}
              </div>
            </div>
          </div>
        ))}
      </div>

      <FormModal
        open={modalOpen}
        title={editing ? "Ubah Pendidikan" : "Tambah Pendidikan"}
        formId={FORM_ID}
        onClose={() => setModalOpen(false)}
        onSubmit={(event) => void handleSubmit(event)}
        busy={saving}
        error={formError}
      >
        <div className="row g-3">
          <div className="col-md-8">
            <label htmlFor="edu-institution" className="form-label">
              Nama institusi <span className="text-danger">*</span>
            </label>
            <input
              id="edu-institution"
              className="form-control"
              value={form.institution}
              onChange={(event) => setForm({ ...form, institution: event.target.value })}
              maxLength={200}
              required
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="edu-level" className="form-label">
              Jenjang
            </label>
            <select
              id="edu-level"
              className="form-select"
              value={form.level}
              onChange={(event) => setForm({ ...form, level: event.target.value })}
            >
              {EDUCATION_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label htmlFor="edu-major" className="form-label">
              Jurusan / Program
            </label>
            <input
              id="edu-major"
              className="form-control"
              value={form.major}
              onChange={(event) => setForm({ ...form, major: event.target.value })}
              maxLength={200}
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="edu-status" className="form-label">
              Status
            </label>
            <select
              id="edu-status"
              className="form-select"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              {EDUCATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label htmlFor="edu-start" className="form-label">
              Tahun mulai
            </label>
            <input
              id="edu-start"
              type="number"
              className="form-control"
              min={1900}
              max={2200}
              value={form.startYear}
              onChange={(event) => setForm({ ...form, startYear: event.target.value })}
              placeholder="2022"
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="edu-end" className="form-label">
              Tahun selesai
            </label>
            <input
              id="edu-end"
              type="number"
              className="form-control"
              min={1900}
              max={2200}
              value={form.endYear}
              onChange={(event) => setForm({ ...form, endYear: event.target.value })}
              placeholder="Kosongkan jika belum selesai"
            />
          </div>
          <div className="col-12">
            <label htmlFor="edu-description" className="form-label">
              Deskripsi
            </label>
            <textarea
              id="edu-description"
              className="form-control"
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={3000}
            />
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        open={deleting !== null}
        title="Hapus Pendidikan"
        message={
          deleting
            ? `Hapus riwayat pendidikan di "${deleting.institution}"? Data juga akan dilepas dari portofolio.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
