export * from "../../shared/types";
import type { PortfolioSection } from "../../shared/types";

export interface ProfileInput {
  fullName: string;
  photoUrl: string | null;
  location: string | null;
  headline: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
}

export interface EducationInput {
  institution: string;
  level: string;
  major: string | null;
  startYear: number | null;
  endYear: number | null;
  status: string;
  description: string | null;
}

export interface SkillInput {
  name: string;
  category: string | null;
  level: string;
  description: string | null;
  startedAt: string | null;
  notes: string | null;
}

export interface ExperienceInput {
  organization: string;
  position: string;
  type: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  achievements: string | null;
}

export interface LearningInput {
  title: string;
  description: string | null;
  category: string;
  sourceName: string | null;
  sourceUrl: string | null;
  startDate: string | null;
  targetDate: string | null;
  completedDate: string | null;
  status: string;
  skillIds?: number[];
}

export interface ProjectInput {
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
  skillIds?: number[];
}

export interface TaskInput {
  title: string;
  description: string | null;
  priority: string;
  status: string;
  deadline: string | null;
}

export interface DocumentationInput {
  problemStatement: string | null;
  solution: string | null;
  challenges: string | null;
  results: string | null;
  lessonsLearned: string | null;
}

export interface ResourceInput {
  type: string;
  title: string | null;
  url: string | null;
  description: string | null;
  fileKey: string | null;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface EvidenceInput {
  type: string;
  title: string | null;
  url: string | null;
  fileKey: string | null;
}

export interface PortfolioInput {
  title: string;
  headline: string | null;
  about: string | null;
  slug: string;
}

export interface SelectionProjectInput {
  projectId: number;
  customDescription?: string | null;
  sortOrder?: number;
}

export interface SelectionsInput {
  sections?: Record<PortfolioSection, boolean>;
  sectionOrder?: PortfolioSection[];
  skillIds?: number[];
  experienceIds?: number[];
  educationIds?: number[];
  projects?: SelectionProjectInput[];
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  category?: string;
  type?: string;
}
