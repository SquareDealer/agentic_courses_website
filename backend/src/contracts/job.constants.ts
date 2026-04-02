export const SUBMISSIONS_QUEUE = 'submissions';
export const DEEP_DIVE_QUEUE = 'deep-dive';

export const SUBMISSIONS_JOBS = {
  PLAN: 'submissions:plan',
  REVIEW: 'submissions:review',
} as const;

export const DEEP_DIVE_JOBS = {
  OPEN_ROOT: 'deep-dive:open-root',
  OPEN_CHILD: 'deep-dive:open-child',
} as const;