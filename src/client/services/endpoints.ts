import type {
  AuthUser,
  DashboardSummary,
  DocumentationInput,
  Education,
  EducationInput,
  EvidenceInput,
  Experience,
  ExperienceInput,
  LearningActivity,
  LearningDetail,
  LearningEvidence,
  LearningInput,
  LearningNote,
  ListParams,
  NoteInput,
  Paginated,
  Portfolio,
  PortfolioInput,
  ProfileInput,
  Project,
  ProjectDetail,
  ProjectDocumentation,
  ProjectInput,
  ProjectResource,
  ProjectTask,
  PublicPortfolio,
  PublicProjectDetail,
  ResourceInput,
  SelectionsInput,
  Skill,
  SkillInput,
  TaskInput,
  UserProfile,
} from "../types";
import { api, ApiError } from "./api";

export interface UploadedFile {
  key: string;
  url: string;
  size: number;
  contentType: string;
}

export const filesApi = {
  async upload(file: File): Promise<UploadedFile> {
    const body = new FormData();
    body.append("file", file);
    let response: Response;
    try {
      response = await fetch("/api/files", { method: "POST", credentials: "include", body });
    } catch {
      throw new ApiError(0, "NETWORK_ERROR", "Tidak dapat terhubung ke server.");
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const errorBody = payload as
        | { error?: { code?: string; message?: string; details?: unknown } }
        | null;
      throw new ApiError(
        response.status,
        errorBody?.error?.code ?? "UPLOAD_FAILED",
        errorBody?.error?.message ?? `Unggah file gagal (${response.status}).`,
        errorBody?.error?.details,
      );
    }
    return (payload as { data: UploadedFile }).data;
  },
};

function toQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ user: AuthUser; expiresAt: string }>("/auth/login", { email, password }),
  logout: () => api.post<{ success: boolean }>("/auth/logout"),
  me: () => api.get<{ user: AuthUser }>("/auth/me"),
};

export const dashboardApi = {
  get: () => api.get<DashboardSummary>("/dashboard"),
};

export const profileApi = {
  get: () => api.get<UserProfile>("/profile"),
  update: (data: Partial<ProfileInput>) => api.put<UserProfile>("/profile", data),
};

export const educationApi = {
  list: () => api.get<Education[]>("/educations"),
  create: (data: EducationInput) => api.post<Education>("/educations", data),
  update: (id: number, data: Partial<EducationInput>) =>
    api.put<Education>(`/educations/${id}`, data),
  remove: (id: number) => api.delete(`/educations/${id}`),
};

export const skillsApi = {
  list: () => api.get<Skill[]>("/skills"),
  create: (data: SkillInput) => api.post<Skill>("/skills", data),
  update: (id: number, data: Partial<SkillInput>) => api.put<Skill>(`/skills/${id}`, data),
  remove: (id: number) => api.delete(`/skills/${id}`),
};

export const experienceApi = {
  list: () => api.get<Experience[]>("/experiences"),
  create: (data: ExperienceInput) => api.post<Experience>("/experiences", data),
  update: (id: number, data: Partial<ExperienceInput>) =>
    api.put<Experience>(`/experiences/${id}`, data),
  remove: (id: number) => api.delete(`/experiences/${id}`),
};

export const learningApi = {
  list: (params: ListParams = {}) =>
    api.get<Paginated<LearningActivity>>(`/learning${toQuery({ ...params })}`),
  get: (id: number) => api.get<LearningDetail>(`/learning/${id}`),
  create: (data: LearningInput) => api.post<LearningDetail>("/learning", data),
  update: (id: number, data: Partial<LearningInput>) =>
    api.put<LearningDetail>(`/learning/${id}`, data),
  remove: (id: number) => api.delete(`/learning/${id}`),
  addNote: (id: number, data: NoteInput) =>
    api.post<LearningNote>(`/learning/${id}/notes`, data),
  updateNote: (id: number, noteId: number, data: Partial<NoteInput>) =>
    api.put<LearningNote>(`/learning/${id}/notes/${noteId}`, data),
  removeNote: (id: number, noteId: number) => api.delete(`/learning/${id}/notes/${noteId}`),
  addEvidence: (id: number, data: EvidenceInput) =>
    api.post<LearningEvidence>(`/learning/${id}/evidences`, data),
  removeEvidence: (id: number, evidenceId: number) =>
    api.delete(`/learning/${id}/evidences/${evidenceId}`),
  setSkills: (id: number, skillIds: number[]) =>
    api.put<LearningDetail>(`/learning/${id}/skills`, { skillIds }),
};

export const projectApi = {
  list: (params: ListParams = {}) =>
    api.get<Paginated<Project>>(`/projects${toQuery({ ...params })}`),
  get: (id: number) => api.get<ProjectDetail>(`/projects/${id}`),
  create: (data: ProjectInput) => api.post<ProjectDetail>("/projects", data),
  update: (id: number, data: Partial<ProjectInput>) =>
    api.put<ProjectDetail>(`/projects/${id}`, data),
  remove: (id: number) => api.delete(`/projects/${id}`),
  createTask: (projectId: number, data: TaskInput) =>
    api.post<ProjectTask>(`/projects/${projectId}/tasks`, data),
  updateTask: (projectId: number, taskId: number, data: Partial<TaskInput>) =>
    api.put<ProjectTask>(`/projects/${projectId}/tasks/${taskId}`, data),
  removeTask: (projectId: number, taskId: number) =>
    api.delete(`/projects/${projectId}/tasks/${taskId}`),
  saveDocumentation: (projectId: number, data: Partial<DocumentationInput>) =>
    api.put<ProjectDocumentation | null>(`/projects/${projectId}/documentation`, data),
  createResource: (projectId: number, data: ResourceInput) =>
    api.post<ProjectResource>(`/projects/${projectId}/resources`, data),
  updateResource: (projectId: number, resourceId: number, data: Partial<ResourceInput>) =>
    api.put<ProjectResource>(`/projects/${projectId}/resources/${resourceId}`, data),
  removeResource: (projectId: number, resourceId: number) =>
    api.delete(`/projects/${projectId}/resources/${resourceId}`),
  setSkills: (projectId: number, skillIds: number[]) =>
    api.put<Skill[]>(`/projects/${projectId}/skills`, { skillIds }),
};

export const portfolioApi = {
  get: () => api.get<Portfolio>("/portfolio"),
  preview: () => api.get<PublicPortfolio>("/portfolio/preview"),
  update: (data: PortfolioInput) => api.put<Portfolio>("/portfolio", data),
  updateSelections: (data: SelectionsInput) => api.put<Portfolio>("/portfolio/selections", data),
  publish: () => api.post<Portfolio>("/portfolio/publish"),
  unpublish: () => api.post<Portfolio>("/portfolio/unpublish"),
};

export const publicApi = {
  portfolio: (slug: string) =>
    api.get<PublicPortfolio>(`/public/portfolio/${encodeURIComponent(slug)}`),
  project: (slug: string, id: number) =>
    api.get<PublicProjectDetail>(
      `/public/portfolio/${encodeURIComponent(slug)}/projects/${id}`,
    ),
};
