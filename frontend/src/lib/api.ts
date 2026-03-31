import type {
  AdminCourse,
  AdminCourseDetail,
  AdminModule,
  AdminTask,
  ConfirmMediaDto,
  CourseAccess,
  CourseDetail,
  CourseSummary,
  CreateCourseDto,
  CreateModuleDto,
  CreateTaskDto,
  DeepDiveSourceType,
  DeepDiveJobStatusResponse,
  GrantCourseAccessDto,
  GetKnowledgeNodeResponse,
  LatestSubmissionResponse,
  MediaItem,
  ModuleRecord,
  OpenDeepDiveResponse,
  PreparedUpload,
  PrepareUploadDto,
  TaskRecord,
  UpdateMediaDto,
  UpdateCourseDto,
  UpdateModuleDto,
  UpdateTaskDto,
  User,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';
const DEFAULT_SUBMISSION_POLL_TIMEOUT_MS = 120000;
const DEFAULT_SUBMISSION_POLL_INTERVAL_MS = 1500;
const DEFAULT_DEEP_DIVE_POLL_TIMEOUT_MS = 120000;
const DEFAULT_DEEP_DIVE_POLL_INTERVAL_MS = 1200;

type ApiErrorPayload = {
  message?: string | string[];
};

type SubmissionJobEnqueueResponse = {
  jobId: string;
  status: 'queued';
};

type SubmissionPollOptions = {
  timeoutMs?: number;
  intervalMs?: number;
};

type DeepDivePollOptions = {
  timeoutMs?: number;
  intervalMs?: number;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const payload = (await response.json()) as ApiErrorPayload;

      if (Array.isArray(payload.message)) {
        message = payload.message.join(', ');
      } else if (typeof payload.message === 'string') {
        message = payload.message;
      }
    } catch {
      // Fall back to the default message if the response body is not JSON.
    }

    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/* ── Auth ───────────────────────────────────────────── */

export function register(email: string, password: string) {
  return requestJson<User>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string) {
  return requestJson<User>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return requestJson<void>('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return requestJson<User>('/me');
}

/* ── Courses (public) ───────────────────────────────── */

export function getCourses() {
  return requestJson<CourseSummary[]>('/courses');
}

export function getCourse(courseId: string) {
  return requestJson<CourseDetail>(`/courses/${courseId}`);
}

/* ── Demo ───────────────────────────────────────────── */

export function startDemo(courseId: string) {
  return requestJson<CourseAccess>(`/courses/${courseId}/demo/start`, {
    method: 'POST',
  });
}

/* ── Modules / Tasks / Submissions (learning) ───────── */

export function getModule(moduleId: string) {
  return requestJson<ModuleRecord>(`/modules/${moduleId}`);
}

export function getTask(taskId: string) {
  return requestJson<TaskRecord>(`/tasks/${taskId}`);
}

export function getLatestSubmission(taskId: string) {
  return requestJson<LatestSubmissionResponse>(
    `/tasks/${taskId}/submissions/latest`,
  );
}

export function submitTask(taskId: string, specMarkdown: string) {
  return requestJson<{ submissionId: string }>(`/tasks/${taskId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ specMarkdown }),
  });
}

export function generatePlan(submissionId: string) {
  return requestJson<SubmissionJobEnqueueResponse>(`/submissions/${submissionId}/plan`, {
    method: 'POST',
  });
}

export function reviewSpec(submissionId: string) {
  return requestJson<SubmissionJobEnqueueResponse>(`/submissions/${submissionId}/review`, {
    method: 'POST',
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForSubmissionOutput<T>(
  taskId: string,
  submissionId: string,
  options: SubmissionPollOptions,
  pick: (submission: LatestSubmissionResponse) => T | undefined,
) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_SUBMISSION_POLL_TIMEOUT_MS;
  const intervalMs = options.intervalMs ?? DEFAULT_SUBMISSION_POLL_INTERVAL_MS;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const latest = await getLatestSubmission(taskId);
      if (latest.submission.id === submissionId) {
        const output = pick(latest);
        if (output !== undefined) {
          return output;
        }
      }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) {
        throw error;
      }
    }

    await sleep(intervalMs);
  }

  throw new ApiError(408, 'Timed out waiting for generation result');
}

export function waitForSubmissionPlan(
  taskId: string,
  submissionId: string,
  options: SubmissionPollOptions = {},
) {
  return waitForSubmissionOutput(
    taskId,
    submissionId,
    options,
    (submission) =>
      submission.plan
        ? {
            planMarkdown: submission.plan.planMarkdown,
          }
        : undefined,
  );
}

export function waitForSubmissionReview(
  taskId: string,
  submissionId: string,
  options: SubmissionPollOptions = {},
) {
  return waitForSubmissionOutput(
    taskId,
    submissionId,
    options,
    (submission) =>
      submission.review
        ? {
            review: submission.review,
          }
        : undefined,
  );
}

/* ── Admin: users ───────────────────────────────────── */

export function getAdminUsers() {
  return requestJson<User[]>('/admin/users');
}

/* ── Admin: courses ─────────────────────────────────── */

export function getAdminCourses() {
  return requestJson<AdminCourse[]>('/admin/courses');
}

export function getAdminCourse(courseId: string) {
  return requestJson<AdminCourseDetail>(`/admin/courses/${courseId}`);
}

export function createCourse(dto: CreateCourseDto) {
  return requestJson<AdminCourse>('/admin/courses', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateCourse(courseId: string, dto: UpdateCourseDto) {
  return requestJson<AdminCourse>(`/admin/courses/${courseId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteCourse(courseId: string) {
  return requestJson<void>(`/admin/courses/${courseId}`, { method: 'DELETE' });
}

/* ── Admin: modules ─────────────────────────────────── */

export function getAdminModule(moduleId: string) {
  return requestJson<ModuleRecord>(`/admin/modules/${moduleId}`);
}

export function createModule(courseId: string, dto: CreateModuleDto) {
  return requestJson<AdminModule>(`/admin/courses/${courseId}/modules`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateModule(moduleId: string, dto: UpdateModuleDto) {
  return requestJson<AdminModule>(`/admin/modules/${moduleId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteModule(moduleId: string) {
  return requestJson<void>(`/admin/modules/${moduleId}`, { method: 'DELETE' });
}

/* ── Admin: tasks ───────────────────────────────────── */

export function createTask(moduleId: string, dto: CreateTaskDto) {
  return requestJson<AdminTask>(`/admin/modules/${moduleId}/tasks`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateTask(taskId: string, dto: UpdateTaskDto) {
  return requestJson<AdminTask>(`/admin/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteTask(taskId: string) {
  return requestJson<void>(`/admin/tasks/${taskId}`, { method: 'DELETE' });
}

/* ── Admin: course access ───────────────────────────── */

export function grantCourseAccess(dto: GrantCourseAccessDto) {
  return requestJson<CourseAccess>('/admin/course-access', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function revokeCourseAccess(userId: string, courseId: string) {
  return requestJson<void>(`/admin/course-access/${userId}/${courseId}`, {
    method: 'DELETE',
  });
}

/* ── Admin: media ───────────────────────────────────── */

export function prepareMediaUpload(dto: PrepareUploadDto) {
  return requestJson<PreparedUpload>('/admin/media/upload-url', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function uploadFileToSignedUrl(uploadUrl: string, file: File) {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  });

  if (!response.ok) {
    throw new ApiError(response.status, `Upload failed with status ${response.status}`);
  }
}

export function listCourseMedia(courseId: string) {
  return requestJson<MediaItem[]>(`/admin/courses/${courseId}/media`);
}

export function createCourseMedia(courseId: string, dto: ConfirmMediaDto) {
  return requestJson<MediaItem>(`/admin/courses/${courseId}/media`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateCourseMedia(
  courseId: string,
  mediaId: string,
  dto: UpdateMediaDto,
) {
  return requestJson<MediaItem>(`/admin/courses/${courseId}/media/${mediaId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteCourseMedia(courseId: string, mediaId: string) {
  return requestJson<void>(`/admin/courses/${courseId}/media/${mediaId}`, {
    method: 'DELETE',
  });
}

export function listModuleMedia(moduleId: string) {
  return requestJson<MediaItem[]>(`/admin/modules/${moduleId}/media`);
}

export function createModuleMedia(moduleId: string, dto: ConfirmMediaDto) {
  return requestJson<MediaItem>(`/admin/modules/${moduleId}/media`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateModuleMedia(
  moduleId: string,
  mediaId: string,
  dto: UpdateMediaDto,
) {
  return requestJson<MediaItem>(`/admin/modules/${moduleId}/media/${mediaId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteModuleMedia(moduleId: string, mediaId: string) {
  return requestJson<void>(`/admin/modules/${moduleId}/media/${mediaId}`, {
    method: 'DELETE',
  });
}

export function listTaskMedia(taskId: string) {
  return requestJson<MediaItem[]>(`/admin/tasks/${taskId}/media`);
}

export function createTaskMedia(taskId: string, dto: ConfirmMediaDto) {
  return requestJson<MediaItem>(`/admin/tasks/${taskId}/media`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateTaskMedia(taskId: string, mediaId: string, dto: UpdateMediaDto) {
  return requestJson<MediaItem>(`/admin/tasks/${taskId}/media/${mediaId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteTaskMedia(taskId: string, mediaId: string) {
  return requestJson<void>(`/admin/tasks/${taskId}/media/${mediaId}`, {
    method: 'DELETE',
  });
}

/* ── Deep Dive ──────────────────────────────────────── */

export function openDeepDiveRoot(input: {
  term: string;
  contextText: string;
  sourceType: DeepDiveSourceType;
  courseId: string;
  moduleId: string;
}) {
  return requestJson<SubmissionJobEnqueueResponse>('/deep-dive/open-root', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function openDeepDiveChild(input: {
  term: string;
  parentNodeId: string;
  contextText: string;
}) {
  return requestJson<SubmissionJobEnqueueResponse>('/deep-dive/open-child', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getDeepDiveJobStatus(jobId: string) {
  return requestJson<DeepDiveJobStatusResponse>(`/deep-dive/jobs/${jobId}`);
}

export async function waitForDeepDiveJob(
  jobId: string,
  options: DeepDivePollOptions = {},
) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_DEEP_DIVE_POLL_TIMEOUT_MS;
  const intervalMs = options.intervalMs ?? DEFAULT_DEEP_DIVE_POLL_INTERVAL_MS;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const status = await getDeepDiveJobStatus(jobId);

    if (status.status === 'completed') {
      if (!status.result) {
        throw new ApiError(500, 'Deep Dive job completed without result');
      }

      return status.result;
    }

    if (status.status === 'failed') {
      throw new ApiError(500, status.errorMessage ?? 'Deep Dive generation failed');
    }

    await sleep(intervalMs);
  }

  throw new ApiError(408, 'Timed out waiting for Deep Dive result');
}

export function getKnowledgeNode(nodeId: string) {
  return requestJson<GetKnowledgeNodeResponse>(`/knowledge-node/${nodeId}`);
}
