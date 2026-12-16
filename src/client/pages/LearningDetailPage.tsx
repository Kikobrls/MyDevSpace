import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { StatusBadge } from "../components/Badges";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorAlert } from "../components/ErrorAlert";
import { FormModal } from "../components/FormModal";
import { LearningFormModal } from "../components/LearningFormModal";
import { Loading } from "../components/Loading";
import { SkillChecklist } from "../components/SkillChecklist";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { filesApi, learningApi, skillsApi } from "../services/endpoints";
import {
  EVIDENCE_TYPES,
  type EvidenceInput,
  type LearningEvidence,
  type LearningNote,
  type NoteInput,
} from "../types";
import { formatDate, formatDateTime, formatRange, toNullable } from "../utils/format";

const NOTE_FORM_ID = "note-form";
const EVIDENCE_FORM_ID = "evidence-form";

function BackToLearning() {
  return (
    <Link to="/learning" className="small text-decoration-none d-inline-flex align-items-center gap-1">
      <i className="bi bi-arrow-left" aria-hidden="true" />
      Kembali ke Learning Tracker
    </Link>
  );
}

export function LearningDetailPage() {
  const { id: idParam } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const id = Number(idParam);
  const validId = Number.isInteger(id) && id > 0;

  const load = useCallback(
    () => (validId ? learningApi.get(id) : Promise.reject(new Error("ID aktivitas tidak valid."))),
    [id, validId],
  );
  const { data, loading, error, reload, setData } = useApi(load);
  const loadSkills = useCallback(() => skillsApi.list(), []);
  const { data: skills } = useApi(loadSkills);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [skillSelection, setSkillSelection] = useState<number[]>([]);
  const [skillSaving, setSkillSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setSkillSelection(data.skills.map((skill) => skill.id));
    // Keyed on id/skills so unrelated refreshes keep the local selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id, data?.skills]);

  const skillDirty =
    data !== null &&
    (skillSelection.length !== data.skills.length ||
      skillSelection.some((skillId) => !data.skills.some((skill) => skill.id === skillId)));

  const handleSaveSkills = async () => {
    if (!data) return;
    setSkillSaving(true);
    try {
      const saved = await learningApi.setSkills(data.id, skillSelection);
      setData(saved);
      toast("Keterampilan aktivitas berhasil diperbarui.");
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setSkillSaving(false);
    }
  };

  const handleDeleteActivity = async () => {
    if (!data) return;
    setDeleteBusy(true);
    try {
      await learningApi.remove(data.id);
      toast("Aktivitas belajar berhasil dihapus.");
      navigate("/learning", { replace: true });
    } catch (err) {
      toast(getErrorMessage(err), "danger");
      setDeleteBusy(false);
    }
  };

  // Notes state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<LearningNote | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteSaving, setNoteSaving] = useState(false);
  const [deletingNote, setDeletingNote] = useState<LearningNote | null>(null);
  const [noteDeleteBusy, setNoteDeleteBusy] = useState(false);

  useEffect(() => {
    if (!noteModalOpen) return;
    setNoteTitle(editingNote?.title ?? "");
    setNoteContent(editingNote?.content ?? "");
    setNoteError(null);
  }, [noteModalOpen, editingNote]);

  const openCreateNote = () => {
    setEditingNote(null);
    setNoteModalOpen(true);
  };

  const openEditNote = (note: LearningNote) => {
    setEditingNote(note);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setNoteError(null);
    const payload: NoteInput = { title: noteTitle.trim(), content: noteContent };
    if (!payload.title) {
      setNoteError("Judul catatan wajib diisi.");
      return;
    }
    setNoteSaving(true);
    try {
      if (editingNote) {
        const saved = await learningApi.updateNote(data.id, editingNote.id, payload);
        setData({ ...data, notes: data.notes.map((note) => (note.id === saved.id ? saved : note)) });
        toast("Catatan berhasil diperbarui.");
      } else {
        const saved = await learningApi.addNote(data.id, payload);
        setData({ ...data, notes: [...data.notes, saved] });
        toast("Catatan berhasil ditambahkan.");
      }
      setNoteModalOpen(false);
    } catch (err) {
      setNoteError(getErrorMessage(err));
    } finally {
      setNoteSaving(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!data || !deletingNote) return;
    setNoteDeleteBusy(true);
    try {
      await learningApi.removeNote(data.id, deletingNote.id);
      setData({ ...data, notes: data.notes.filter((note) => note.id !== deletingNote.id) });
      toast("Catatan berhasil dihapus.");
      setDeletingNote(null);
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setNoteDeleteBusy(false);
    }
  };

  // Evidence state
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [evidenceType, setEvidenceType] = useState<string>(EVIDENCE_TYPES[0]);
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceFileKey, setEvidenceFileKey] = useState("");
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [evidenceSaving, setEvidenceSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingEvidence, setDeletingEvidence] = useState<LearningEvidence | null>(null);
  const [evidenceDeleteBusy, setEvidenceDeleteBusy] = useState(false);

  useEffect(() => {
    if (!evidenceModalOpen) return;
    setEvidenceType(EVIDENCE_TYPES[0]);
    setEvidenceTitle("");
    setEvidenceUrl("");
    setEvidenceFileKey("");
    setEvidenceError(null);
  }, [evidenceModalOpen]);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setEvidenceError(null);
    setUploading(true);
    try {
      const uploaded = await filesApi.upload(file);
      setEvidenceFileKey(uploaded.key);
      toast("File berhasil diunggah.");
    } catch (err) {
      setEvidenceError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEvidence = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setEvidenceError(null);
    const isFile = evidenceType === "File";
    const payload: EvidenceInput = {
      type: evidenceType,
      title: toNullable(evidenceTitle),
      url: isFile ? null : toNullable(evidenceUrl),
      fileKey: isFile ? toNullable(evidenceFileKey) : null,
    };
    if (isFile && !payload.fileKey) {
      setEvidenceError("Unggah file atau isi file key terlebih dahulu.");
      return;
    }
    if (!isFile && !payload.url) {
      setEvidenceError("URL bukti wajib diisi.");
      return;
    }
    setEvidenceSaving(true);
    try {
      const saved = await learningApi.addEvidence(data.id, payload);
      setData({ ...data, evidences: [...data.evidences, saved] });
      toast("Bukti pembelajaran berhasil ditambahkan.");
      setEvidenceModalOpen(false);
    } catch (err) {
      setEvidenceError(getErrorMessage(err));
    } finally {
      setEvidenceSaving(false);
    }
  };

  const handleDeleteEvidence = async () => {
    if (!data || !deletingEvidence) return;
    setEvidenceDeleteBusy(true);
    try {
      await learningApi.removeEvidence(data.id, deletingEvidence.id);
      setData({
        ...data,
        evidences: data.evidences.filter((evidence) => evidence.id !== deletingEvidence.id),
      });
      toast("Bukti pembelajaran berhasil dihapus.");
      setDeletingEvidence(null);
    } catch (err) {
      toast(getErrorMessage(err), "danger");
    } finally {
      setEvidenceDeleteBusy(false);
    }
  };

  if (!validId) {
    return (
      <div>
        <BackToLearning />
        <div className="card border-0 mt-3">
          <EmptyState
            icon="bi-exclamation-circle"
            title="Aktivitas tidak ditemukan"
            description="ID aktivitas belajar tidak valid."
            action={
              <Link to="/learning" className="btn btn-primary btn-sm">
                Kembali ke Learning Tracker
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
        <BackToLearning />
        <Loading label="Memuat detail aktivitas..." />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <BackToLearning />
        <div className="mt-3">
          <ErrorAlert message={error ?? "Aktivitas belajar tidak ditemukan."} />
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={reload}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" /> Coba Lagi
          </button>
          <Link to="/learning" className="btn btn-light">
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackToLearning />

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mt-3 mb-4">
        <div className="min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <StatusBadge status={data.status} />
            <span className="badge text-bg-light border">{data.category}</span>
          </div>
          <h1 className="h3 fw-bold mb-1">{data.title}</h1>
          <p className="text-muted small mb-0">
            Terakhir diperbarui {formatDateTime(data.updatedAt)}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => setEditOpen(true)}
          >
            <i className="bi bi-pencil me-1" aria-hidden="true" /> Ubah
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
        <div className="col-lg-8">
          <div className="card border-0 h-100">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-3">Informasi Aktivitas</h2>
              {data.description ? (
                <p className="text-secondary pre-line">{data.description}</p>
              ) : (
                <p className="text-muted fst-italic">Belum ada deskripsi aktivitas.</p>
              )}
              {data.sourceName || data.sourceUrl ? (
                <div className="alert alert-light border d-flex align-items-start gap-2 mb-4">
                  <i className="bi bi-link-45deg fs-5 text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="small fw-semibold">Sumber pembelajaran</div>
                    {data.sourceUrl ? (
                      <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="text-break">
                        {data.sourceName || data.sourceUrl}
                        <i className="bi bi-box-arrow-up-right ms-1 small" aria-hidden="true" />
                      </a>
                    ) : (
                      <div>{data.sourceName}</div>
                    )}
                  </div>
                </div>
              ) : null}
              <div className="row g-3">
                <InfoItem
                  icon="bi-calendar-event"
                  label="Tanggal mulai"
                  value={formatDate(data.startDate)}
                />
                <InfoItem
                  icon="bi-flag"
                  label="Target penyelesaian"
                  value={formatDate(data.targetDate)}
                />
                <InfoItem
                  icon="bi-check2-circle"
                  label="Tanggal selesai"
                  value={formatDate(data.completedDate)}
                />
                <InfoItem
                  icon="bi-clock-history"
                  label="Rentang belajar"
                  value={formatRange(data.startDate, data.targetDate, "Sekarang")}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h6 fw-bold mb-0">Keterampilan Terkait</h2>
                <span className="badge text-bg-light border">{data.skills.length} dipilih</span>
              </div>
              <SkillChecklist
                skills={skills ?? []}
                selected={skillSelection}
                onChange={setSkillSelection}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm mt-3"
                disabled={!skillDirty || skillSaving}
                onClick={() => void handleSaveSkills()}
              >
                {skillSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check2 me-1" aria-hidden="true" /> Simpan Keterampilan
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="alert alert-info d-flex align-items-center gap-2 small">
        <i className="bi bi-shield-lock" aria-hidden="true" />
        <span>
          Catatan dan bukti pembelajaran selalu bersifat privat dan tidak pernah ditampilkan pada
          portofolio publik.
        </span>
      </div>

      <div className="row g-4">
        <div className="col-xl-7">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h6 fw-bold mb-0">Catatan Belajar</h2>
                  <p className="small text-muted mb-0">{data.notes.length} catatan tersimpan</p>
                </div>
                <button type="button" className="btn btn-sm btn-primary" onClick={openCreateNote}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Catatan
                </button>
              </div>

              {data.notes.length === 0 ? (
                <EmptyState
                  icon="bi-journal-text"
                  title="Belum ada catatan"
                  description="Simpan rangkuman, insight, atau potongan kode penting dari proses belajar."
                  action={
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={openCreateNote}>
                      Tulis Catatan Pertama
                    </button>
                  }
                />
              ) : (
                <div className="d-flex flex-column gap-3">
                  {data.notes.map((note) => (
                    <article key={note.id} className="note-card">
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <div className="min-w-0">
                          <h3 className="h6 fw-bold mb-1">{note.title}</h3>
                          <div className="small text-muted">
                            Dibuat {formatDateTime(note.createdAt)}
                            {note.updatedAt !== note.createdAt
                              ? ` · Diperbarui ${formatDateTime(note.updatedAt)}`
                              : ""}
                          </div>
                        </div>
                        <div className="d-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openEditNote(note)}
                            aria-label={`Ubah catatan ${note.title}`}
                          >
                            <i className="bi bi-pencil" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeletingNote(note)}
                            aria-label={`Hapus catatan ${note.title}`}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {note.content ? (
                        <p className="small text-secondary pre-line mt-3 mb-0">{note.content}</p>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-xl-5">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h6 fw-bold mb-0">Bukti Pembelajaran</h2>
                  <p className="small text-muted mb-0">{data.evidences.length} bukti tersimpan</p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => setEvidenceModalOpen(true)}
                >
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Tambah Bukti
                </button>
              </div>

              {data.evidences.length === 0 ? (
                <EmptyState
                  icon="bi-patch-check"
                  title="Belum ada bukti"
                  description="Tambahkan tautan dokumentasi, repository, sertifikat, atau file pendukung."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.evidences.map((evidence) => (
                    <div key={evidence.id} className="evidence-item">
                      <div className="min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="badge text-bg-light border">{evidence.type}</span>
                          <span className="small text-muted">
                            {formatDateTime(evidence.createdAt)}
                          </span>
                        </div>
                        <div className="fw-semibold small">
                          {evidence.title || evidence.type}
                        </div>
                        {evidence.url ? (
                          <a
                            href={evidence.url}
                            target="_blank"
                            rel="noreferrer"
                            className="small text-break"
                          >
                            {evidence.url}
                            <i className="bi bi-box-arrow-up-right ms-1 small" aria-hidden="true" />
                          </a>
                        ) : null}
                        {evidence.fileKey ? (
                          <a
                            href={`/api/files/${encodeURIComponent(evidence.fileKey)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="small text-break d-block"
                          >
                            <i className="bi bi-paperclip me-1" aria-hidden="true" />
                            {evidence.fileKey}
                          </a>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger flex-shrink-0"
                        onClick={() => setDeletingEvidence(evidence)}
                        aria-label={`Hapus bukti ${evidence.title || evidence.type}`}
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <LearningFormModal
        open={editOpen}
        editing={data}
        skills={skills ?? []}
        onClose={() => setEditOpen(false)}
        onSaved={(saved) => {
          setData(saved);
          setEditOpen(false);
        }}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Hapus Aktivitas Belajar"
        message={`Hapus aktivitas "${data.title}"? Semua catatan dan bukti di dalamnya ikut terhapus permanen.`}
        busy={deleteBusy}
        onConfirm={() => void handleDeleteActivity()}
        onCancel={() => setDeleteOpen(false)}
      />

      <FormModal
        open={noteModalOpen}
        title={editingNote ? "Ubah Catatan" : "Tambah Catatan"}
        formId={NOTE_FORM_ID}
        onClose={() => setNoteModalOpen(false)}
        onSubmit={(event) => void handleSaveNote(event)}
        busy={noteSaving}
        error={noteError}
        size="lg"
      >
        <div className="row g-3">
          <div className="col-12">
            <label htmlFor="note-title" className="form-label">
              Judul catatan <span className="text-danger">*</span>
            </label>
            <input
              id="note-title"
              className="form-control"
              value={noteTitle}
              onChange={(event) => setNoteTitle(event.target.value)}
              maxLength={200}
              required
              autoFocus
            />
          </div>
          <div className="col-12">
            <label htmlFor="note-content" className="form-label">
              Isi catatan
            </label>
            <textarea
              id="note-content"
              className="form-control font-monospace"
              rows={10}
              value={noteContent}
              onChange={(event) => setNoteContent(event.target.value)}
              maxLength={20000}
              placeholder="Tulis rangkuman, insight, contoh kode, atau pertanyaan yang muncul..."
            />
          </div>
        </div>
      </FormModal>

      <FormModal
        open={evidenceModalOpen}
        title="Tambah Bukti Pembelajaran"
        formId={EVIDENCE_FORM_ID}
        onClose={() => setEvidenceModalOpen(false)}
        onSubmit={(event) => void handleSaveEvidence(event)}
        busy={evidenceSaving}
        error={evidenceError}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="evidence-type" className="form-label">
              Jenis bukti
            </label>
            <select
              id="evidence-type"
              className="form-select"
              value={evidenceType}
              onChange={(event) => setEvidenceType(event.target.value)}
            >
              {EVIDENCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label htmlFor="evidence-title" className="form-label">
              Judul bukti
            </label>
            <input
              id="evidence-title"
              className="form-control"
              value={evidenceTitle}
              onChange={(event) => setEvidenceTitle(event.target.value)}
              maxLength={200}
              placeholder="Opsional"
            />
          </div>
          {evidenceType === "File" ? (
            <>
              <div className="col-12">
                <label htmlFor="evidence-file" className="form-label">
                  Unggah file <span className="text-danger">*</span>
                </label>
                <input
                  id="evidence-file"
                  type="file"
                  className="form-control"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.md"
                  onChange={(event) => void handleUpload(event)}
                  disabled={uploading}
                />
                <div className="form-text">
                  Gambar maks. 2 MB; dokumen (PDF/TXT/MD) maks. 5 MB. Membutuhkan penyimpanan file
                  yang aktif.
                </div>
              </div>
              <div className="col-12">
                <label htmlFor="evidence-file-key" className="form-label">
                  File key
                </label>
                <input
                  id="evidence-file-key"
                  className="form-control font-monospace"
                  value={evidenceFileKey}
                  onChange={(event) => setEvidenceFileKey(event.target.value)}
                  maxLength={300}
                  placeholder={uploading ? "Mengunggah..." : "Terisi otomatis setelah unggah"}
                />
              </div>
            </>
          ) : (
            <div className="col-12">
              <label htmlFor="evidence-url" className="form-label">
                URL bukti <span className="text-danger">*</span>
              </label>
              <input
                id="evidence-url"
                type="url"
                className="form-control"
                value={evidenceUrl}
                onChange={(event) => setEvidenceUrl(event.target.value)}
                maxLength={500}
                placeholder="https://..."
                required
              />
            </div>
          )}
        </div>
      </FormModal>

      <ConfirmModal
        open={deletingNote !== null}
        title="Hapus Catatan"
        message={deletingNote ? `Hapus catatan "${deletingNote.title}"?` : ""}
        busy={noteDeleteBusy}
        onConfirm={() => void handleDeleteNote()}
        onCancel={() => setDeletingNote(null)}
      />

      <ConfirmModal
        open={deletingEvidence !== null}
        title="Hapus Bukti Pembelajaran"
        message={
          deletingEvidence
            ? `Hapus bukti "${deletingEvidence.title || deletingEvidence.type}"?`
            : ""
        }
        busy={evidenceDeleteBusy}
        onConfirm={() => void handleDeleteEvidence()}
        onCancel={() => setDeletingEvidence(null)}
      />
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="col-sm-6">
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
