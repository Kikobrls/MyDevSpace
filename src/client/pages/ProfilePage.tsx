import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { PageHeader } from "../components/PageHeader";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../services/api";
import { profileApi } from "../services/endpoints";
import { initials, toNullable } from "../utils/format";

interface ProfileFormState {
  fullName: string;
  photoUrl: string;
  location: string;
  headline: string;
  bio: string;
  githubUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
}

const EMPTY_FORM: ProfileFormState = {
  fullName: "",
  photoUrl: "",
  location: "",
  headline: "",
  bio: "",
  githubUrl: "",
  linkedinUrl: "",
  websiteUrl: "",
};

export function ProfilePage() {
  const toast = useToast();
  const load = useCallback(() => profileApi.get(), []);
  const { data, loading, error, setData } = useApi(load);

  const [form, setForm] = useState<ProfileFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setForm({
      fullName: data.fullName ?? "",
      photoUrl: data.photoUrl ?? "",
      location: data.location ?? "",
      headline: data.headline ?? "",
      bio: data.bio ?? "",
      githubUrl: data.githubUrl ?? "",
      linkedinUrl: data.linkedinUrl ?? "",
      websiteUrl: data.websiteUrl ?? "",
    });
  }, [data]);

  const update = (key: keyof ProfileFormState, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!form.fullName.trim()) {
      setFormError("Nama lengkap wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const saved = await profileApi.update({
        fullName: form.fullName.trim(),
        photoUrl: toNullable(form.photoUrl),
        location: toNullable(form.location),
        headline: toNullable(form.headline),
        bio: toNullable(form.bio),
        githubUrl: toNullable(form.githubUrl),
        linkedinUrl: toNullable(form.linkedinUrl),
        websiteUrl: toNullable(form.websiteUrl),
      });
      setData(saved);
      toast("Profil berhasil disimpan.");
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Personal Profile"
        subtitle="Informasi pribadi dan profesional yang dipakai di portofolio."
      />

      <ErrorAlert message={error} />
      {loading && !data ? <Loading label="Memuat profil..." /> : null}

      {data ? (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="card border-0 text-center">
              <div className="card-body py-4">
                {form.photoUrl.trim() ? (
                  <img
                    src={form.photoUrl}
                    alt="Foto profil"
                    className="avatar avatar-xl mx-auto mb-3"
                  />
                ) : (
                  <span className="avatar avatar-xl avatar-placeholder mx-auto mb-3">
                    {initials(form.fullName || data.fullName) || (
                      <i className="bi bi-person-fill" aria-hidden="true" />
                    )}
                  </span>
                )}
                <h2 className="h5 fw-bold mb-1">{form.fullName.trim() || "Nama Anda"}</h2>
                <p className="text-muted mb-2">{form.headline.trim() || "Headline profesional"}</p>
                {form.location.trim() ? (
                  <div className="small text-muted">
                    <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                    {form.location}
                  </div>
                ) : null}
                <p className="small text-muted mt-3 mb-0">
                  Terakhir diperbarui:{" "}
                  {new Date(data.updatedAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <form className="card border-0" onSubmit={(event) => void handleSubmit(event)}>
              <div className="card-body">
                <h3 className="h6 fw-bold mb-3">Informasi Utama</h3>
                {formError ? (
                  <div className="alert alert-danger py-2" role="alert">
                    {formError}
                  </div>
                ) : null}

                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="profile-name" className="form-label">
                      Nama lengkap <span className="text-danger">*</span>
                    </label>
                    <input
                      id="profile-name"
                      className="form-control"
                      value={form.fullName}
                      onChange={(event) => update("fullName", event.target.value)}
                      maxLength={150}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="profile-headline" className="form-label">
                      Headline profesional
                    </label>
                    <input
                      id="profile-headline"
                      className="form-control"
                      value={form.headline}
                      onChange={(event) => update("headline", event.target.value)}
                      maxLength={200}
                      placeholder="Full-stack Developer · Cloud Enthusiast"
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="profile-location" className="form-label">
                      Lokasi
                    </label>
                    <input
                      id="profile-location"
                      className="form-control"
                      value={form.location}
                      onChange={(event) => update("location", event.target.value)}
                      maxLength={150}
                      placeholder="Bandung, Indonesia"
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="profile-photo" className="form-label">
                      URL foto profil
                    </label>
                    <input
                      id="profile-photo"
                      className="form-control"
                      value={form.photoUrl}
                      onChange={(event) => update("photoUrl", event.target.value)}
                      placeholder="https://..."
                      maxLength={500}
                    />
                    <div className="form-text">
                      Gunakan URL gambar publik (https) agar tampil di portofolio publik.
                    </div>
                  </div>
                  <div className="col-12">
                    <label htmlFor="profile-bio" className="form-label">
                      Biografi
                    </label>
                    <textarea
                      id="profile-bio"
                      className="form-control"
                      rows={5}
                      value={form.bio}
                      onChange={(event) => update("bio", event.target.value)}
                      maxLength={5000}
                      placeholder="Ceritakan singkat tentang diri dan minat profesional Anda."
                    />
                  </div>
                </div>

                <hr className="my-4" />
                <h3 className="h6 fw-bold mb-3">Tautan Profesional</h3>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label htmlFor="profile-github" className="form-label">
                      GitHub
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="bi bi-github" aria-hidden="true" />
                      </span>
                      <input
                        id="profile-github"
                        className="form-control"
                        value={form.githubUrl}
                        onChange={(event) => update("githubUrl", event.target.value)}
                        placeholder="https://github.com/username"
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <label htmlFor="profile-linkedin" className="form-label">
                      LinkedIn
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="bi bi-linkedin" aria-hidden="true" />
                      </span>
                      <input
                        id="profile-linkedin"
                        className="form-control"
                        value={form.linkedinUrl}
                        onChange={(event) => update("linkedinUrl", event.target.value)}
                        placeholder="https://linkedin.com/in/username"
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <label htmlFor="profile-website" className="form-label">
                      Website pribadi
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="bi bi-globe" aria-hidden="true" />
                      </span>
                      <input
                        id="profile-website"
                        className="form-control"
                        value={form.websiteUrl}
                        onChange={(event) => update("websiteUrl", event.target.value)}
                        placeholder="https://contoh.com"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="card-footer bg-transparent border-0 pt-0 pb-3 px-3">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2 me-1" aria-hidden="true" /> Simpan Profil
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
