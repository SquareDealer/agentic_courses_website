// deep-dive

export type DeepDiveOpenRootJob = {
  term: string;
  userId: string;
};

export type DeepDiveOpenChildJob = {
  parentTerm: string;
  term: string;
  userId: string;
};

export type SubmissionPlanJob = {
  submissionId: string;
  userId: string;
  force?: boolean;
  role?: string;
};

export type SubmissionReviewJob = {
  submissionId: string;
  userId: string;
  force?: boolean;
  role?: string;
};