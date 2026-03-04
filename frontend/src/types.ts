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
