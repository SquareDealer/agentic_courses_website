import { SUBMISSIONS_JOBS } from "./job.constants";
import { DEEP_DIVE_JOBS } from "./job.constants";
import type { SubmissionPlanJob, SubmissionReviewJob, DeepDiveOpenChildJob, DeepDiveOpenRootJob } from "./job.types";

export interface JobMap {
  [SUBMISSIONS_JOBS.PLAN]: SubmissionPlanJob;
  [SUBMISSIONS_JOBS.REVIEW]: SubmissionReviewJob;
  [DEEP_DIVE_JOBS.OPEN_ROOT]: DeepDiveOpenRootJob;
  [DEEP_DIVE_JOBS.OPEN_CHILD]: DeepDiveOpenChildJob;
}