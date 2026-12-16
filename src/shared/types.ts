// Shared domain constants and DTO types used by both the React client and the Worker API.

export const SKILL_LEVELS = [
  "Beginner",
  "Basic",
  "Intermediate",
  "Advanced",
  "Expert",
] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const EDUCATION_LEVELS = [
  "SD",
  "SMP",
  "SMA/SMK",
  "D3",
  "D4",
  "S1",
  "S2",
  "S3",
  "Bootcamp",
  "Course",
  "Other",
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const EDUCATION_STATUSES = ["Planned", "On Going", "Graduated", "Dropped Out"] as const;
export type EducationStatus = (typeof EDUCATION_STATUSES)[number];

export const EXPERIENCE_TYPES = [
  "Academic",
  "Personal",
  "Internship",
  "Freelance",
  "Organization",
  "Professional Work",
] as const;
export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];

export const LEARNING_CATEGORIES = [
  "Programming",
  "Web Development",
  "Database",
  "Software Engineering",
  "UI/UX",
  "Networking",
  "Cybersecurity",
  "Artificial Intelligence",
  "Other",
] as const;
export type LearningCategory = (typeof LEARNING_CATEGORIES)[number];

export const LEARNING_STATUSES = [
  "Planned",
  "In Progress",
  "Completed",
  "On Hold",
  "Cancelled",
] as const;
export type LearningStatus = (typeof LEARNING_STATUSES)[number];

export const EVIDENCE_TYPES = [
  "Documentation URL",
  "Repository URL",
  "Certificate URL",
  "File",
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const PROJECT_TYPES = [
  "Academic",
  "Personal",
  "Freelance",
  "Internship",
  "Experimental",
] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_STATUSES = [
  "Planned",
  "In Progress",
  "Paused",
  "Completed",
  "Archived",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const DIFFICULTY_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const TASK_STATUSES = ["Todo", "In Progress", "Done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["Low", "Medium", "High"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const RESOURCE_TYPES = [
  "GitHub Repository",
  "Live Demo",
  "Screenshot",
  "Documentation",
  "File",
] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const PORTFOLIO_SECTIONS = [
  "profile",
  "education",
  "skills",
  "experience",
  "projects",
] as const;
export type PortfolioSection = (typeof PORTFOLIO_SECTIONS)[number];

export const PORTFOLIO_VISIBILITIES = ["private", "public"] as const;
export type PortfolioVisibility = (typeof PORTFOLIO_VISIBILITIES)[number];

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface AuthUser {
  id: number;
  email: string;
}

export interface UserProfile {
  id: number;
  fullName: string;
  photoUrl: string | null;
  location: string | null;
  headline: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  updatedAt: string;
}

export interface Education {
  id: number;
  institution: string;
  level: string;
  major: string | null;
  startYear: number | null;
  endYear: number | null;
  status: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Skill {
  id: number;
  skillId: number;
  name: string;
  category: string | null;
  level: SkillLevel;
  description: string | null;
  startedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Experience {
  id: number;
  organization: string;
  position: string;
  type: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  achievements: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LearningActivity {
  id: number;
  title: string;
  description: string | null;
  category: string;
  sourceName: string | null;
  sourceUrl: string | null;
  startDate: string | null;
  targetDate: string | null;
  completedDate: string | null;
  status: string;
  skills: Skill[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningNote {
  id: number;
  activityId: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface LearningEvidence {
  id: number;
  activityId: number;
  type: string;
  title: string | null;
  url: string | null;
  fileKey: string | null;
  createdAt: string;
}

export interface LearningDetail extends LearningActivity {
  notes: LearningNote[];
  evidences: LearningEvidence[];
}

export interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  objective: string | null;
  category: string | null;
  projectType: string;
  difficulty: string | null;
  status: string;
  startDate: string | null;
  targetDate: string | null;
  completedDate: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  skills: Skill[];
  taskStats: TaskStats;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: number;
  projectId: number;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDocumentation {
  id: number;
  projectId: number;
  problemStatement: string | null;
  solution: string | null;
  challenges: string | null;
  results: string | null;
  lessonsLearned: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectResource {
  id: number;
  projectId: number;
  type: string;
  title: string | null;
  url: string | null;
  description: string | null;
  fileKey: string | null;
  createdAt: string;
}

export interface ProjectDetail extends Project {
  tasks: ProjectTask[];
  documentation: ProjectDocumentation | null;
  resources: ProjectResource[];
}

export interface PortfolioProjectSelection {
  projectId: number;
  projectName: string;
  projectStatus: string;
  customDescription: string | null;
  sortOrder: number;
}

export interface Portfolio {
  id: number;
  title: string;
  headline: string | null;
  about: string | null;
  slug: string;
  visibility: PortfolioVisibility;
  publishedAt: string | null;
  sections: Record<PortfolioSection, boolean>;
  sectionOrder: PortfolioSection[];
  skillIds: number[];
  experienceIds: number[];
  educationIds: number[];
  projects: PortfolioProjectSelection[];
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardSummary {
  hasOwner: boolean;
  profile: {
    fullName: string;
    headline: string | null;
    photoUrl: string | null;
  } | null;
  counts: {
    skills: number;
    educations: number;
    experiences: number;
    learningTotal: number;
    learningByStatus: Record<string, number>;
    projectsTotal: number;
    projectsByStatus: Record<string, number>;
    projectsCompleted: number;
    tasksOpen: number;
  };
  recentLearning: Array<{
    id: number;
    title: string;
    status: string;
    category: string;
    updatedAt: string;
  }>;
  recentProjects: Array<{
    id: number;
    name: string;
    status: string;
    updatedAt: string;
  }>;
  portfolio: {
    slug: string;
    visibility: PortfolioVisibility;
    publishedAt: string | null;
    title: string;
  } | null;
}

export interface PublicProfile {
  fullName: string;
  photoUrl: string | null;
  location: string | null;
  headline: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
}

export interface PublicEducation {
  institution: string;
  level: string;
  major: string | null;
  startYear: number | null;
  endYear: number | null;
  status: string;
  description: string | null;
}

export interface PublicSkill {
  name: string;
  category: string | null;
  level: string;
  description: string | null;
}

export interface PublicExperience {
  organization: string;
  position: string;
  type: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  achievements: string | null;
}

export interface PublicProjectCard {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  projectType: string;
  difficulty: string | null;
  completedDate: string | null;
  technologies: string[];
  repositoryUrl: string | null;
  demoUrl: string | null;
}

export interface PublicPortfolio {
  title: string;
  headline: string | null;
  about: string | null;
  slug: string;
  publishedAt: string | null;
  sections: Record<PortfolioSection, boolean>;
  sectionOrder: PortfolioSection[];
  profile: PublicProfile | null;
  educations: PublicEducation[];
  skills: PublicSkill[];
  experiences: PublicExperience[];
  projects: PublicProjectCard[];
}

export interface PublicProjectDetail extends PublicProjectCard {
  objective: string | null;
  documentation: {
    problemStatement: string | null;
    solution: string | null;
    challenges: string | null;
    results: string | null;
    lessonsLearned: string | null;
  } | null;
  resources: Array<{
    type: string;
    title: string | null;
    url: string;
    description: string | null;
  }>;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
