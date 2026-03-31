// deep-dive
import { AuthUser } from '../auth/types/auth-user.type'
import { DeepDiveSourceType } from '../deep-dive/dto/open-root-request.dto';

export type DeepDiveOpenRootJobPayload = {
  term: string;
  contextText: string;
  sourceType: DeepDiveSourceType;
  courseId: string;
  moduleId: string;
};

export type DeepDiveOpenRootJob = {
  id: string;
  payload: DeepDiveOpenRootJobPayload;
  userContext: AuthUser;
};

export type DeepDiveOpenChildJobPayload = {
  term: string;
  parentNodeId: string;
  contextText: string;
};

export type DeepDiveOpenChildJob = {
  id: string;
  payload: DeepDiveOpenChildJobPayload;
  userContext: AuthUser;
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