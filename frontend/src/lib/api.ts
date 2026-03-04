import type {
  LatestSubmissionResponse,
  ModuleRecord,
  ReviewRecord,
  TaskRecord,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

type ApiErrorPayload = {
  message?: string | string[];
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
  return requestJson<{ planMarkdown: string }>(`/submissions/${submissionId}/plan`, {
    method: 'POST',
  });
}

export function reviewSpec(submissionId: string) {
  return requestJson<{ review: ReviewRecord }>(`/submissions/${submissionId}/review`, {
    method: 'POST',
  });
}
