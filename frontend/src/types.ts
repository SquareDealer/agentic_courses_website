export type TaskSummary = {
  id: string;
  title: string;
  taskType: string;
};

export type ModuleRecord = {
  id: string;
  courseId: string;
  title: string;
  order: number;
  contentMarkdown: string;
  finalTaskId: string | null;
  tasks: TaskSummary[];
};

export type TaskRecord = {
  id: string;
  moduleId: string;
  title: string;
  taskType: string;
  promptMarkdown: string;
  rubricMarkdown: string;
};

export type ReviewIssue = {
  title: string;
  detail: string;
  severity: 'low' | 'medium' | 'high';
  howToFix: string;
};

export type ReviewAmbiguity = {
  unclearPart: string;
  whyUnclear: string;
  questionsToAsk: string[];
};

export type ReviewSuggestion = {
  suggestion: string;
  rationale: string;
};

export type ReviewRecord = {
  scorePercent: number;
  summary: string;
  issues: ReviewIssue[];
  ambiguities: ReviewAmbiguity[];
  missingRequirements: string[];
  strongPoints: string[];
  suggestions: ReviewSuggestion[];
};

export type SubmissionRecord = {
  id: string;
  taskId: string;
  userId: string;
  specMarkdown: string;
  createdAt: string;
};

export type PlannerRecord = {
  planMarkdown: string;
  model: string;
  promptVersion: string;
  createdAt: string;
};

export type LatestSubmissionResponse = {
  submission: SubmissionRecord;
  plan?: PlannerRecord;
  review?: ReviewRecord & {
    model: string;
    promptVersion: string;
    createdAt: string;
  };
};

/* ── Auth / User ────────────────────────────────────── */

export type User = {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
};

/* ── Courses (public) ───────────────────────────────── */

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  demoModuleId: string | null;
};

export type ModuleSummary = {
  id: string;
  title: string;
  order: number;
};

export type CourseDetail = {
  id: string;
  title: string;
  description: string;
  demoModuleId: string | null;
  modules: ModuleSummary[];
};

/* ── Admin ──────────────────────────────────────────── */

export type AdminCourse = {
  id: string;
  title: string;
  description: string;
  isPublished: boolean;
  demoModuleId: string | null;
  createdAt: string;
};

export type AdminModuleSummary = {
  id: string;
  title: string;
  order: number;
  finalTaskId: string | null;
  createdAt: string;
};

export type AdminCourseDetail = AdminCourse & {
  modules: AdminModuleSummary[];
};

export type AdminModule = {
  id: string;
  courseId: string;
  title: string;
  order: number;
  contentMarkdown: string;
  finalTaskId: string | null;
  createdAt: string;
};

export type AdminTask = {
  id: string;
  moduleId: string;
  title: string;
  taskType: string;
  promptMarkdown: string;
  rubricMarkdown: string;
  createdAt: string;
};

export type CourseAccess = {
  id: string;
  userId: string;
  courseId: string;
  accessType: 'DEMO' | 'FULL';
  grantedByUserId: string;
  createdAt: string;
};

/* ── Admin DTOs ─────────────────────────────────────── */

export type CreateCourseDto = {
  title: string;
  description: string;
  isPublished?: boolean;
  demoModuleId?: string | null;
};

export type UpdateCourseDto = {
  title?: string;
  description?: string;
  isPublished?: boolean;
  demoModuleId?: string | null;
};

export type CreateModuleDto = {
  title: string;
  order: number;
  contentMarkdown: string;
  finalTaskId?: string | null;
};

export type UpdateModuleDto = {
  title?: string;
  order?: number;
  contentMarkdown?: string;
  finalTaskId?: string | null;
};

export type CreateTaskDto = {
  title: string;
  taskType: 'SPEC_MD';
  promptMarkdown: string;
  rubricMarkdown: string;
};

export type UpdateTaskDto = {
  title?: string;
  taskType?: 'SPEC_MD';
  promptMarkdown?: string;
  rubricMarkdown?: string;
};

export type GrantCourseAccessDto = {
  userId: string;
  courseId: string;
  accessType: 'DEMO' | 'FULL';
};
