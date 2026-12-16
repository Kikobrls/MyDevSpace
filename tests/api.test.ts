import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { hashPassword } from "../src/server/helpers/crypto";
import type {
  AuthUser,
  DashboardSummary,
  Education,
  Experience,
  LearningDetail,
  LearningNote,
  Paginated,
  Portfolio,
  ProfileInput,
  ProjectDetail,
  ProjectResource,
  ProjectTask,
  PublicPortfolio,
  PublicProjectDetail,
  Skill,
  UserProfile,
} from "../src/shared/types";

const BASE = "https://mydevspace.test";
const OWNER = {
  email: "owner@example.com",
  password: "OwnerPass123!",
  fullName: "Budi Santoso",
};
const SLUG = "budi-santoso";

let cookie = "";

interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

interface CallOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  rawBody?: BodyInit;
}

async function call(path: string, options: CallOptions = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  if (options.auth !== false && cookie) headers.set("cookie", cookie);
  let body: BodyInit | undefined;
  if (options.rawBody !== undefined) {
    body = options.rawBody;
  } else if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }
  return SELF.fetch(`${BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
  });
}

async function data<T>(res: Response): Promise<T> {
  const payload = (await res.json()) as { data: T };
  return payload.data;
}

async function apiError(res: Response): Promise<ApiErrorBody> {
  const payload = (await res.json()) as { error: ApiErrorBody };
  return payload.error;
}

async function loginRaw(email: string, password: string, ip?: string): Promise<Response> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (ip) headers["x-forwarded-for"] = ip;
  return SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password }),
  });
}

function cookieFrom(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const pair = setCookie.split(";")[0] ?? "";
  expect(pair).toMatch(/^mds_session=/);
  return pair;
}

const TABLES = [
  "portfolio_projects",
  "portfolio_skills",
  "portfolio_experiences",
  "portfolio_educations",
  "portfolios",
  "project_documentations",
  "project_resources",
  "project_tasks",
  "project_skills",
  "projects",
  "learning_evidences",
  "learning_activity_skills",
  "learning_notes",
  "learning_activities",
  "experiences",
  "educations",
  "user_skills",
  "skills",
  "user_profiles",
  "sessions",
  "login_attempts",
  "users",
];

async function resetDatabase(): Promise<void> {
  await env.DB.batch(TABLES.map((table) => env.DB.prepare(`DELETE FROM ${table}`)));
}

async function seedOwner(): Promise<void> {
  const hash = await hashPassword(OWNER.password);
  const user = await env.DB.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id")
    .bind(OWNER.email, hash)
    .first<{ id: number }>();
  if (!user) throw new Error("Failed to seed owner user");
  await env.DB.prepare("INSERT INTO user_profiles (user_id, full_name) VALUES (?, ?)")
    .bind(user.id, OWNER.fullName)
    .run();
  await env.DB.prepare("INSERT INTO portfolios (user_id, title, slug) VALUES (?, ?, ?)")
    .bind(user.id, `${OWNER.fullName} - Portfolio`, SLUG)
    .run();
}

async function createSkill(name = "TypeScript", level = "Advanced"): Promise<Skill> {
  const res = await call("/api/skills", {
    method: "POST",
    body: { name, level, category: "Programming" },
  });
  expect(res.status).toBe(201);
  return data<Skill>(res);
}

async function createProject(
  name: string,
  status: "Planned" | "In Progress" | "Completed",
  extra: Record<string, unknown> = {},
): Promise<ProjectDetail> {
  const res = await call("/api/projects", {
    method: "POST",
    body: { name, projectType: "Personal", status, ...extra },
  });
  expect(res.status).toBe(201);
  return data<ProjectDetail>(res);
}

beforeEach(async () => {
  await resetDatabase();
  await seedOwner();
  const res = await loginRaw(OWNER.email, OWNER.password);
  expect(res.status).toBe(200);
  cookie = cookieFrom(res);
});

describe("health and authentication", () => {
  it("exposes a health endpoint and protects admin routes", async () => {
    const health = await call("/api/health", { auth: false });
    expect(health.status).toBe(200);
    expect(await data<{ status: string }>(health)).toEqual({ status: "ok" });

    const profile = await call("/api/profile", { auth: false });
    expect(profile.status).toBe(401);
    expect((await apiError(profile)).code).toBe("UNAUTHENTICATED");

    const mutate = await call("/api/projects", {
      method: "POST",
      auth: false,
      body: { name: "Tanpa Login", projectType: "Personal" },
    });
    expect(mutate.status).toBe(401);
  });

  it("rejects bad credentials with the same response for unknown and known emails", async () => {
    const unknown = await loginRaw("nobody@example.com", "WrongPass123!", "198.51.100.1");
    const wrong = await loginRaw(OWNER.email, "WrongPass123!", "198.51.100.2");
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    const a = await apiError(unknown);
    const b = await apiError(wrong);
    expect(a.code).toBe("INVALID_CREDENTIALS");
    expect(b.code).toBe("INVALID_CREDENTIALS");
    expect(a.message).toBe(b.message);
  });

  it("creates an HttpOnly session cookie and returns the current user", async () => {
    const res = await loginRaw(OWNER.email, OWNER.password, "198.51.100.3");
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Max-Age=604800");
    const body = await data<{ user: AuthUser; expiresAt: string }>(res);
    expect(body.user.email).toBe(OWNER.email);
    expect(body.user.email).not.toBeUndefined();
    expect(JSON.stringify(body)).not.toContain("password");

    const me = await call("/api/auth/me", { headers: { cookie: cookieFrom(res) } });
    expect(me.status).toBe(200);
    expect((await data<{ user: AuthUser }>(me)).user.email).toBe(OWNER.email);
  });

  it("invalidates the session on logout", async () => {
    const logout = await call("/api/auth/logout", { method: "POST" });
    expect(logout.status).toBe(200);

    const me = await call("/api/auth/me");
    expect(me.status).toBe(401);
  });

  it("rate limits repeated failed logins for the same IP", async () => {
    const ip = "203.0.113.77";
    for (let i = 0; i < 8; i += 1) {
      const res = await loginRaw(OWNER.email, "WrongPass123!", ip);
      expect(res.status).toBe(401);
    }
    const blocked = await loginRaw(OWNER.email, OWNER.password, ip);
    expect(blocked.status).toBe(429);
    expect((await apiError(blocked)).code).toBe("RATE_LIMITED");

    // Another IP is unaffected.
    const other = await loginRaw(OWNER.email, OWNER.password, "203.0.113.78");
    expect(other.status).toBe(200);
  });

  it("blocks cross-site state changes but allows same-origin requests", async () => {
    const crossOrigin = await call("/api/auth/logout", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(crossOrigin.status).toBe(403);
    expect((await apiError(crossOrigin)).code).toBe("CSRF_REJECTED");

    const crossSite = await call("/api/auth/logout", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(crossSite.status).toBe(403);

    const sameOrigin = await call("/api/auth/logout", {
      method: "POST",
      headers: { origin: BASE, "sec-fetch-site": "same-origin" },
    });
    expect(sameOrigin.status).toBe(200);
  });
});

describe("profile, education, skills, and experience", () => {
  it("reads and updates the owner profile with validation", async () => {
    const initial = await call("/api/profile");
    expect(initial.status).toBe(200);
    expect((await data<UserProfile>(initial)).fullName).toBe(OWNER.fullName);

    const payload: Partial<ProfileInput> = {
      fullName: "  Budi Santoso  ",
      headline: "Backend Developer",
      location: "Bandung",
      bio: "Belajar sambil membangun.",
      githubUrl: "https://github.com/budi",
      websiteUrl: "",
    };
    const updated = await call("/api/profile", { method: "PUT", body: payload });
    expect(updated.status).toBe(200);
    const profile = await data<UserProfile>(updated);
    expect(profile.fullName).toBe("Budi Santoso");
    expect(profile.headline).toBe("Backend Developer");
    expect(profile.githubUrl).toBe("https://github.com/budi");
    expect(profile.websiteUrl).toBeNull();

    const invalid = await call("/api/profile", {
      method: "PUT",
      body: { fullName: "Budi", githubUrl: "javascript:alert(1)" },
    });
    expect(invalid.status).toBe(422);
    const error = await apiError(invalid);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(Array.isArray(error.details)).toBe(true);
  });

  it("supports full CRUD for educations", async () => {
    const invalid = await call("/api/educations", {
      method: "POST",
      body: { institution: "Universitas", level: "Tidak Ada" },
    });
    expect(invalid.status).toBe(422);

    const createdRes = await call("/api/educations", {
      method: "POST",
      body: {
        institution: "Universitas Indonesia",
        level: "S1",
        major: "Ilmu Komputer",
        startYear: 2020,
        endYear: 2024,
        status: "Graduated",
      },
    });
    expect(createdRes.status).toBe(201);
    const education = await data<Education>(createdRes);
    expect(education.institution).toBe("Universitas Indonesia");
    expect(education.startYear).toBe(2020);

    const updated = await call(`/api/educations/${education.id}`, {
      method: "PUT",
      body: { major: "Teknik Informatika" },
    });
    expect(updated.status).toBe(200);
    expect((await data<Education>(updated)).major).toBe("Teknik Informatika");

    const list = await call("/api/educations");
    expect((await data<Education[]>(list)).map((item) => item.id)).toEqual([education.id]);

    const removed = await call(`/api/educations/${education.id}`, { method: "DELETE" });
    expect(removed.status).toBe(204);

    const missing = await call(`/api/educations/${education.id}`, { method: "DELETE" });
    expect(missing.status).toBe(404);
  });

  it("supports skills with duplicate detection and ownership", async () => {
    const skill = await createSkill("TypeScript", "Advanced");
    expect(skill.name).toBe("TypeScript");
    expect(skill.level).toBe("Advanced");

    const duplicate = await call("/api/skills", {
      method: "POST",
      body: { name: "TypeScript", level: "Beginner" },
    });
    expect(duplicate.status).toBe(409);
    expect((await apiError(duplicate)).code).toBe("CONFLICT");

    const updated = await call(`/api/skills/${skill.id}`, {
      method: "PUT",
      body: { level: "Expert", description: "Dipakai tiap hari" },
    });
    expect(updated.status).toBe(200);
    const next = await data<Skill>(updated);
    expect(next.level).toBe("Expert");
    expect(next.description).toBe("Dipakai tiap hari");

    const list = await call("/api/skills");
    expect((await data<Skill[]>(list)).length).toBe(1);

    const removed = await call(`/api/skills/${skill.id}`, { method: "DELETE" });
    expect(removed.status).toBe(204);
  });

  it("supports full CRUD for experiences", async () => {
    const createdRes = await call("/api/experiences", {
      method: "POST",
      body: {
        organization: "Himpunan Mahasiswa",
        position: "Ketua Divisi Web",
        type: "Organization",
        startDate: "2023-01-01",
        description: "Mengelola situs organisasi.",
      },
    });
    expect(createdRes.status).toBe(201);
    const experience = await data<Experience>(createdRes);
    expect(experience.organization).toBe("Himpunan Mahasiswa");

    const updated = await call(`/api/experiences/${experience.id}`, {
      method: "PUT",
      body: { endDate: "2023-12-31", achievements: "Menyelesaikan 3 rilis" },
    });
    expect(updated.status).toBe(200);
    expect((await data<Experience>(updated)).endDate).toBe("2023-12-31");

    const list = await call("/api/experiences");
    expect((await data<Experience[]>(list)).length).toBe(1);

    const removed = await call(`/api/experiences/${experience.id}`, { method: "DELETE" });
    expect(removed.status).toBe(204);
  });
});

describe("learning tracker and private notes", () => {
  it("tracks activities, notes, evidence, skills, and dashboard counts", async () => {
    const skill = await createSkill("SQL", "Intermediate");

    const invalid = await call("/api/learning", {
      method: "POST",
      body: { title: "Kursus SQL", category: "Tidak Ada" },
    });
    expect(invalid.status).toBe(422);

    const createdRes = await call("/api/learning", {
      method: "POST",
      body: {
        title: "Belajar SQL Dasar",
        category: "Database",
        status: "In Progress",
        sourceName: "Dokumentasi SQLite",
        sourceUrl: "https://sqlite.org/docs.html",
        skillIds: [skill.id],
      },
    });
    expect(createdRes.status).toBe(201);
    const activity = await data<LearningDetail>(createdRes);
    expect(activity.title).toBe("Belajar SQL Dasar");
    expect(activity.skills.map((item) => item.name)).toEqual(["SQL"]);
    expect(activity.notes).toEqual([]);
    expect(activity.evidences).toEqual([]);

    const noteRes = await call(`/api/learning/${activity.id}/notes`, {
      method: "POST",
      body: { title: "Catatan JOIN", content: "CATATAN RAHASIA 123" },
    });
    expect(noteRes.status).toBe(201);
    const note = await data<LearningNote>(noteRes);
    expect(note.content).toBe("CATATAN RAHASIA 123");

    const updatedNote = await call(`/api/learning/${activity.id}/notes/${note.id}`, {
      method: "PUT",
      body: { content: "CATATAN RAHASIA 456" },
    });
    expect(updatedNote.status).toBe(200);
    expect((await data<LearningNote>(updatedNote)).content).toBe("CATATAN RAHASIA 456");

    const evidenceRes = await call(`/api/learning/${activity.id}/evidences`, {
      method: "POST",
      body: {
        type: "Documentation URL",
        title: "BUKTI RAHASIA 789",
        url: "https://example.com/bukti-rahasia",
      },
    });
    expect(evidenceRes.status).toBe(201);

    const badEvidence = await call(`/api/learning/${activity.id}/evidences`, {
      method: "POST",
      body: { type: "File", title: "Tanpa file" },
    });
    expect(badEvidence.status).toBe(422);

    const detailRes = await call(`/api/learning/${activity.id}`);
    expect(detailRes.status).toBe(200);
    const detail = await data<LearningDetail>(detailRes);
    expect(detail.notes).toHaveLength(1);
    expect(detail.evidences).toHaveLength(1);
    expect(detail.evidences[0]?.title).toBe("BUKTI RAHASIA 789");

    const listRes = await call("/api/learning?search=SQL&status=In%20Progress");
    expect(listRes.status).toBe(200);
    const list = await data<Paginated<LearningDetail>>(listRes);
    expect(list.total).toBe(1);
    expect(list.items[0]?.id).toBe(activity.id);
    expect(JSON.stringify(list)).not.toContain("RAHASIA");

    const dashboardRes = await call("/api/dashboard");
    expect(dashboardRes.status).toBe(200);
    const dashboard = await data<DashboardSummary>(dashboardRes);
    expect(dashboard.counts.learningTotal).toBe(1);
    expect(dashboard.counts.skills).toBe(1);

    const notes = await call(`/api/learning/${activity.id}/notes`, { auth: false });
    expect(notes.status).toBe(401);

    const deleteNote = await call(`/api/learning/${activity.id}/notes/${note.id}`, {
      method: "DELETE",
    });
    expect(deleteNote.status).toBe(204);

    const deleteActivity = await call(`/api/learning/${activity.id}`, { method: "DELETE" });
    expect(deleteActivity.status).toBe(204);
    const afterDelete = await call(`/api/learning/${activity.id}`);
    expect(afterDelete.status).toBe(404);
  });
});

describe("projects, tasks, documentation, and resources", () => {
  it("manages a project and its sub-resources", async () => {
    const skill = await createSkill("Hono", "Intermediate");
    const project = await createProject("API Catatan", "In Progress", {
      description: "REST API sederhana",
      objective: "Belajar Hono",
      skillIds: [skill.id],
    });
    expect(project.skills.map((item) => item.name)).toEqual(["Hono"]);
    expect(project.taskStats.total).toBe(0);

    const taskRes = await call(`/api/projects/${project.id}/tasks`, {
      method: "POST",
      body: { title: "Desain skema", priority: "High", deadline: "2026-12-31" },
    });
    expect(taskRes.status).toBe(201);
    const task = await data<ProjectTask>(taskRes);
    expect(task.status).toBe("Todo");

    const doneTask = await call(`/api/projects/${project.id}/tasks/${task.id}`, {
      method: "PUT",
      body: { status: "Done" },
    });
    expect(doneTask.status).toBe(200);

    const docRes = await call(`/api/projects/${project.id}/documentation`, {
      method: "PUT",
      body: {
        problemStatement: "Catatan tersebar",
        solution: "API terpusat",
        lessonsLearned: "Dokumentasi penting",
      },
    });
    expect(docRes.status).toBe(200);

    // Documentation is updated in place: still exactly one row per project.
    const docUpdate = await call(`/api/projects/${project.id}/documentation`, {
      method: "PUT",
      body: { results: "Rilis berjalan" },
    });
    expect(docUpdate.status).toBe(200);
    const docRow = await env.DB.prepare("SELECT COUNT(*) AS total FROM project_documentations WHERE project_id = ?")
      .bind(project.id)
      .first<{ total: number }>();
    expect(docRow?.total).toBe(1);

    const resourceRes = await call(`/api/projects/${project.id}/resources`, {
      method: "POST",
      body: {
        type: "GitHub Repository",
        title: "Repo",
        url: "https://github.com/example/api-catatan",
      },
    });
    expect(resourceRes.status).toBe(201);
    const resource = await data<ProjectResource>(resourceRes);

    const invalidResource = await call(`/api/projects/${project.id}/resources`, {
      method: "POST",
      body: { type: "File", title: "Tanpa file" },
    });
    expect(invalidResource.status).toBe(422);

    const detailRes = await call(`/api/projects/${project.id}`);
    expect(detailRes.status).toBe(200);
    const detail = await data<ProjectDetail>(detailRes);
    expect(detail.tasks).toHaveLength(1);
    expect(detail.taskStats.done).toBe(1);
    expect(detail.documentation?.solution).toBe("API terpusat");
    expect(detail.documentation?.results).toBe("Rilis berjalan");
    expect(detail.resources).toHaveLength(1);

    const listRes = await call("/api/projects?search=Catatan&status=In%20Progress");
    const list = await data<Paginated<ProjectDetail>>(listRes);
    expect(list.total).toBe(1);

    const removeResource = await call(
      `/api/projects/${project.id}/resources/${resource.id}`,
      { method: "DELETE" },
    );
    expect(removeResource.status).toBe(204);

    const removeTask = await call(`/api/projects/${project.id}/tasks/${task.id}`, {
      method: "DELETE",
    });
    expect(removeTask.status).toBe(204);

    const removeProject = await call(`/api/projects/${project.id}`, { method: "DELETE" });
    expect(removeProject.status).toBe(204);

    // Cascades clean up documentation and resources.
    const orphanDocs = await env.DB.prepare(
      "SELECT COUNT(*) AS total FROM project_documentations WHERE project_id = ?",
    )
      .bind(project.id)
      .first<{ total: number }>();
    expect(orphanDocs?.total).toBe(0);
  });
});

describe("portfolio builder and public portfolio", () => {
  it("enforces completed-only selection, publishes, hides private data, and unpublishes", async () => {
    const skill = await createSkill("TypeScript", "Advanced");

    const educationRes = await call("/api/educations", {
      method: "POST",
      body: { institution: "Institut Teknologi Bandung", level: "S1", major: "Informatika" },
    });
    const education = await data<Education>(educationRes);

    const experienceRes = await call("/api/experiences", {
      method: "POST",
      body: {
        organization: "PT Contoh",
        position: "Magang Backend",
        type: "Internship",
        startDate: "2025-06-01",
      },
    });
    const experience = await data<Experience>(experienceRes);

    const completed = await createProject("Sistem Kasir", "Completed", {
      description: "Deskripsi proyek asli",
      objective: "Membantu UMKM",
      skillIds: [skill.id],
    });
    const planned = await createProject("Proyek Rencana", "Planned", {
      description: "Belum selesai",
    });

    await call(`/api/projects/${completed.id}/tasks`, {
      method: "POST",
      body: { title: "Task internal rahasia" },
    });
    await call(`/api/projects/${completed.id}/documentation`, {
      method: "PUT",
      body: {
        problemStatement: "Pencatatan manual",
        solution: "Aplikasi kasir",
        lessonsLearned: "Testing dulu",
      },
    });
    await call(`/api/projects/${completed.id}/resources`, {
      method: "POST",
      body: {
        type: "GitHub Repository",
        title: "Repo Kasir",
        url: "https://github.com/example/kasir",
      },
    });

    const learningRes = await call("/api/learning", {
      method: "POST",
      body: { title: "Belajar Privasi", category: "Database", status: "Completed" },
    });
    const learning = await data<LearningDetail>(learningRes);
    await call(`/api/learning/${learning.id}/notes`, {
      method: "POST",
      body: { title: "Catatan", content: "CATATAN RAHASIA 123" },
    });
    await call(`/api/learning/${learning.id}/evidences`, {
      method: "POST",
      body: {
        type: "Documentation URL",
        title: "BUKTI RAHASIA 789",
        url: "https://example.com/bukti-rahasia",
      },
    });

    // Private by default: no public access.
    const beforePublish = await call(`/api/public/portfolio/${SLUG}`, { auth: false });
    expect(beforePublish.status).toBe(404);
    const preview = await call("/api/portfolio/preview");
    expect(preview.status).toBe(200);

    const baseUpdate = await call("/api/portfolio", {
      method: "PUT",
      body: {
        title: "Portofolio Budi",
        headline: "Backend Developer",
        about: "Suka membangun API.",
        slug: "budi-dev",
      },
    });
    expect(baseUpdate.status).toBe(200);
    expect((await data<Portfolio>(baseUpdate)).slug).toBe("budi-dev");

    const invalidSlug = await call("/api/portfolio", {
      method: "PUT",
      body: { title: "Portofolio Budi", slug: "Slug Tidak Valid!" },
    });
    expect(invalidSlug.status).toBe(422);

    const rejectedNonCompleted = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { projects: [{ projectId: planned.id }] },
    });
    expect(rejectedNonCompleted.status).toBe(422);
    expect((await apiError(rejectedNonCompleted)).code).toBe("VALIDATION_ERROR");

    const selections = await call("/api/portfolio/selections", {
      method: "PUT",
      body: {
        sections: {
          profile: true,
          education: true,
          skills: true,
          experience: false,
          projects: true,
        },
        sectionOrder: ["projects", "profile", "skills", "education", "experience"],
        skillIds: [skill.id],
        experienceIds: [experience.id],
        educationIds: [education.id],
        projects: [
          {
            projectId: completed.id,
            customDescription: "Aplikasi kasir untuk UMKM lokal.",
            sortOrder: 0,
          },
        ],
      },
    });
    expect(selections.status).toBe(200);
    const selected = await data<Portfolio>(selections);
    expect(selected.projects.map((item) => item.projectId)).toEqual([completed.id]);
    expect(selected.projects[0]?.customDescription).toBe("Aplikasi kasir untuk UMKM lokal.");
    expect(selected.sectionOrder[0]).toBe("projects");

    const previewRes = await call("/api/portfolio/preview");
    const previewData = await data<PublicPortfolio>(previewRes);
    expect(previewData.projects[0]?.description).toBe("Aplikasi kasir untuk UMKM lokal.");
    expect(previewData.experiences).toEqual([]);
    expect(previewData.sections.experience).toBe(false);

    const publish = await call("/api/portfolio/publish", { method: "POST" });
    expect(publish.status).toBe(200);
    const published = await data<Portfolio>(publish);
    expect(published.visibility).toBe("public");
    expect(published.publishedAt).not.toBeNull();

    const publicRes = await call("/api/public/portfolio/budi-dev", { auth: false });
    expect(publicRes.status).toBe(200);
    const rawPublic = await publicRes.text();
    const publicPortfolio = (JSON.parse(rawPublic) as { data: PublicPortfolio }).data;
    expect(publicPortfolio.title).toBe("Portofolio Budi");
    expect(publicPortfolio.profile?.fullName).toBe(OWNER.fullName);
    expect(publicPortfolio.projects.map((item) => item.id)).toEqual([completed.id]);
    expect(publicPortfolio.projects[0]?.description).toBe("Aplikasi kasir untuk UMKM lokal.");
    expect(publicPortfolio.projects[0]?.technologies).toEqual(["TypeScript"]);
    expect(publicPortfolio.educations.map((item) => item.institution)).toEqual([
      "Institut Teknologi Bandung",
    ]);
    expect(publicPortfolio.skills.map((item) => item.name)).toEqual(["TypeScript"]);
    expect(publicPortfolio.experiences).toEqual([]);
    expect(publicPortfolio.sectionOrder).toEqual([
      "projects",
      "profile",
      "skills",
      "education",
      "experience",
    ]);

    // Public responses never expose account, learning, note, evidence, or task data.
    expect(rawPublic).not.toContain(OWNER.email);
    expect(rawPublic).not.toContain('"email"');
    expect(rawPublic).not.toContain("password");
    expect(rawPublic).not.toContain("RAHASIA");
    expect(rawPublic).not.toContain("bukti-rahasia");
    expect(rawPublic).not.toContain("Belajar Privasi");
    expect(rawPublic).not.toContain("Task internal");
    expect(rawPublic).not.toContain("Proyek Rencana");

    const publicProjectRes = await call(
      `/api/public/portfolio/budi-dev/projects/${completed.id}`,
      { auth: false },
    );
    expect(publicProjectRes.status).toBe(200);
    const rawProject = await publicProjectRes.text();
    const publicProject = (JSON.parse(rawProject) as { data: PublicProjectDetail }).data;
    expect(publicProject.name).toBe("Sistem Kasir");
    expect(publicProject.description).toBe("Aplikasi kasir untuk UMKM lokal.");
    expect(publicProject.documentation?.solution).toBe("Aplikasi kasir");
    expect(publicProject.resources.map((item) => item.title)).toEqual(["Repo Kasir"]);
    expect(rawProject).not.toContain("RAHASIA");
    expect(rawProject).not.toContain(OWNER.email);
    expect(rawProject).not.toContain("Task internal");

    const plannedDetail = await call(
      `/api/public/portfolio/budi-dev/projects/${planned.id}`,
      { auth: false },
    );
    expect(plannedDetail.status).toBe(404);
    const missingSlug = await call("/api/public/portfolio/tidak-ada", { auth: false });
    expect(missingSlug.status).toBe(404);

    // Moving a project away from Completed removes it from the portfolio selection.
    const reopen = await call(`/api/projects/${completed.id}`, {
      method: "PUT",
      body: { status: "In Progress" },
    });
    expect(reopen.status).toBe(200);
    const portfolioAfterReopen = await call("/api/portfolio");
    expect((await data<Portfolio>(portfolioAfterReopen)).projects).toEqual([]);

    const publicAfterReopen = await call("/api/public/portfolio/budi-dev", { auth: false });
    expect((await data<PublicPortfolio>(publicAfterReopen)).projects).toEqual([]);

    // Hiding the projects section removes access to the public project detail page.
    const completeAgain = await call(`/api/projects/${completed.id}`, {
      method: "PUT",
      body: { status: "Completed" },
    });
    expect((await data<ProjectDetail>(completeAgain)).status).toBe("Completed");
    const reselect = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { projects: [{ projectId: completed.id }] },
    });
    expect(reselect.status).toBe(200);
    await call("/api/portfolio/publish", { method: "POST" });
    const hideProjects = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { sections: { projects: false } },
    });
    expect(hideProjects.status).toBe(200);
    const hiddenPublic = await call("/api/public/portfolio/budi-dev", { auth: false });
    expect((await data<PublicPortfolio>(hiddenPublic)).projects).toEqual([]);
    const hiddenDetail = await call(
      `/api/public/portfolio/budi-dev/projects/${completed.id}`,
      { auth: false },
    );
    expect(hiddenDetail.status).toBe(404);

    // Legacy or out-of-band status drift is pruned when publishing again.
    const showProjects = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { sections: { projects: true } },
    });
    expect(showProjects.status).toBe(200);
    await env.DB.prepare("UPDATE projects SET status = 'Archived' WHERE id = ?")
      .bind(completed.id)
      .run();
    const republish = await call("/api/portfolio/publish", { method: "POST" });
    expect(republish.status).toBe(200);
    expect((await data<Portfolio>(republish)).projects).toEqual([]);

    // Private again after unpublish, while the authenticated preview still works.
    const unpublish = await call("/api/portfolio/unpublish", { method: "POST" });
    expect(unpublish.status).toBe(200);
    const unpublished = await data<Portfolio>(unpublish);
    expect(unpublished.visibility).toBe("private");
    expect(unpublished.publishedAt).toBeNull();

    const afterUnpublish = await call("/api/public/portfolio/budi-dev", { auth: false });
    expect(afterUnpublish.status).toBe(404);
    const previewAfter = await call("/api/portfolio/preview");
    expect(previewAfter.status).toBe(200);
  });

  it("rejects duplicate slugs and invalid section order", async () => {
    await env.DB.prepare(
      "INSERT INTO users (email, password_hash) VALUES (?, ?)",
    )
      .bind("other@example.com", await hashPassword("OtherPass123!"))
      .run();
    const other = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
      .bind("other@example.com")
      .first<{ id: number }>();
    await env.DB.prepare("INSERT INTO portfolios (user_id, title, slug) VALUES (?, ?, ?)")
      .bind(other?.id, "Other", "other-slug")
      .run();

    const duplicateSlug = await call("/api/portfolio", {
      method: "PUT",
      body: { title: "Portofolio Budi", slug: "other-slug" },
    });
    expect(duplicateSlug.status).toBe(409);
    expect((await apiError(duplicateSlug)).code).toBe("CONFLICT");

    const badOrder = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { sectionOrder: ["profile", "profile", "skills", "experience", "projects"] },
    });
    expect(badOrder.status).toBe(422);

    const foreignSkill = await call("/api/portfolio/selections", {
      method: "PUT",
      body: { skillIds: [999_999] },
    });
    expect(foreignSkill.status).toBe(422);
  });
});

describe("optional file storage", () => {
  it("reports storage as not configured when the R2 binding is absent", async () => {
    const form = new FormData();
    form.append("file", new File(["hello"], "catatan.txt", { type: "text/plain" }));
    const res = await call("/api/files", { method: "POST", rawBody: form });
    expect(res.status).toBe(503);
    expect((await apiError(res)).code).toBe("STORAGE_NOT_CONFIGURED");

    const download = await call("/api/files/abcdef0123456789.txt");
    expect(download.status).toBe(503);
  });
});
