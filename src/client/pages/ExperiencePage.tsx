import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { FormModal } from "../components/FormModal";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { experienceApi } from "../services/endpoints";
import { EXPERIENCE_TYPES, type Experience, type ExperienceInput } from "../types";
import { dateInputValue, formatRange, toNullable } from "../utils/format";

interface ExperienceFormState {
  organization: string;
  position: string;
  type: string;
  startDate: string;
  endDate: string;
  description: string;
  achievements: string;
}

const EMPTY_FORM: ExperienceFormState = {
  organization: "",
  position: "",
  type: "Personal",
  startDate: "",
  endDate: "",
  description: "",
  achievements: "",
};

const FORM_ID = "experience-form";

const TYPE_VARIANT: Record<string, string> = {
  Academic: "success",
  Personal: "secondary",
  Internship: "info",
  Freelance: "warning",
  Organization: "primary",
  "Professional Work": "dark",
};

export function ExperiencePage() {
  const toast = useToast();
  const load = useCallback(() => experienceApi.list(), []);
  const { data, loading, error, reload } = useApi(load);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Experience | null>(null);
  const [form, setForm] = useState<ExperienceFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Experience | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      setForm({
        organization: editing.organization,
        position: editing.position,
        type: editing.type,
        startDate: dateInputValue(editing.startDate),
        endDate: dateInputValue(editing.endDate),
        description: editing.description ?? "",
        achievements: editing.achievements ?? "",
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

  const openEdit = (item: Experience) => {
    setEditing(item);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload: ExperienceInput = {
      organization: form.organization.trim(),
      position: form.position.trim(),
      type: form.type,
      startDate: toNullable(form.startDate),
      endDate: toNullable(form.endDate),
      description: toNullable(form.description),
      achievements: toNullable(form.achievements),
    };
    if (!payload.organization || !payload.position) {
      setFormError("Nama organisasi dan posisi wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await experienceApi.update(editing.id, payload);
        toast("Pengalaman berhasil diperbarui.");
      } else {
        await experienceApi.create(payload);
        toast("Pengalaman berhasil ditambahkan.");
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
      await experienceApi.remove(deleting.id);
      toast("Pengalaman berhasil dihapus.");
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
        title="Experiences"
        subtitle="Pengalaman akademik, organisasi, magang, freelance, dan profesional."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Pengalaman
          </button>
        }
      />

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat pengalaman..." /> : null}

      {data && data.length === 0 ? (
        <div className="card border-0">
          <EmptyState
            icon="bi-briefcase"
            title="Belum ada pengalaman"
            description="Catat pengalaman yang relevan untuk perjalanan profesional Anda."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                Tambah Pengalaman
              </button>
            }
          />
        </div>
      ) : null}

      <div className="row g-3">
        {data?.map((item) => (
          <div key={item.id} className="col-12">
            <div className="card border-0">
              <div className="card-body">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <h2 className="h6 fw-bold mb-0">{item.position}</h2>
                      <Badge label={item.type} variant={TYPE_VARIANT[item.type] ?? "secondary"} />
                    </div>
                    <div className="text-primary fw-semibold">{item.organization}</div>
                    <div className="small text-muted mt-1">
                      <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                      {formatRange(item.startDate, item.endDate)}
                    </div>
                  </div>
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

                {item.description ? (
                  <p className="mt-3 mb-0 small text-secondary pre-line">{item.description}</p>
                ) : null}
                {item.achievements ? (
                  <div className="mt-3">
                    <div className="small fw-semibold text-uppercase text-muted mb-1">
                      Pencapaian
                    </div>
                    <p className="mb-0 small text-secondary pre-line">{item.achievements}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      <FormModal
        open={modalOpen}
        title={editing ? "Ubah Pengalaman" : "Tambah Pengalaman"}
        formId={FORM_ID}
        onClose={() => setModalOpen(false)}
        onSubmit={(event) => void handleSubmit(event)}
        busy={saving}
        error={formError}
        size="lg"
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="exp-position" className="form-label">
              Posisi <span className="text-danger">*</span>
            </label>
            <input
              id="exp-position"
              className="form-control"
              value={form.position}
              onChange={(event) => setForm({ ...form, position: event.target.value })}
              maxLength={200}
              required
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="exp-organization" className="form-label">
              Organisasi / Perusahaan <span className="text-danger">*</span>
            </label>
            <input
              id="exp-organization"
              className="form-control"
              value={form.organization}
              onChange={(event) => setForm({ ...form, organization: event.target.value })}
              maxLength={200}
              required
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="exp-type" className="form-label">
              Jenis pengalaman
            </label>
            <select
              id="exp-type"
              className="form-select"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              {EXPERIENCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="exp-start" className="form-label">
              Tanggal mulai
            </label>
            <input
              id="exp-start"
              type="date"
              className="form-control"
              value={form.startDate}
              onChange={(event) => setForm({ ...form, startDate: event.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="exp-end" className="form-label">
              Tanggal selesai
            </label>
            <input
              id="exp-end"
              type="date"
              className="form-control"
              value={form.endDate}
              onChange={(event) => setForm({ ...form, endDate: event.target.value })}
            />
            <div className="form-text">Kosongkan jika masih berlangsung.</div>
          </div>
          <div className="col-12">
            <label htmlFor="exp-description" className="form-label">
              Deskripsi
            </label>
            <textarea
              id="exp-description"
              className="form-control"
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={5000}
            />
          </div>
          <div className="col-12">
            <label htmlFor="exp-achievements" className="form-label">
              Pencapaian
            </label>
            <textarea
              id="exp-achievements"
              className="form-control"
              rows={3}
              value={form.achievements}
              onChange={(event) => setForm({ ...form, achievements: event.target.value })}
              maxLength={5000}
            />
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        open={deleting !== null}
        title="Hapus Pengalaman"
        message={
          deleting
            ? `Hapus pengalaman "${deleting.position}" di ${deleting.organization}? Data juga akan dilepas dari portofolio.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
