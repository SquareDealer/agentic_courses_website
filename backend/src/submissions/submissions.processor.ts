import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { SUBMISSIONS_JOBS, SUBMISSIONS_QUEUE } from '../contracts/job.constants';
import type { JobMap } from '../contracts/job.map';
import { SubmissionsService } from './submissions.service';

@Processor(SUBMISSIONS_QUEUE)
export class SubmissionsProcessor extends WorkerHost {
    constructor(private readonly submissionService: SubmissionsService) {
        super();
    }

    async process(job: Job<JobMap[keyof JobMap]>) {
        const bullMqJobId = this.resolveJobId(job);

        switch (job.name) {
            case SUBMISSIONS_JOBS.PLAN:
                return this.submissionService.handleSubmissionPlan(
                    job.data as JobMap[typeof SUBMISSIONS_JOBS.PLAN],
                    bullMqJobId,
                );
            case SUBMISSIONS_JOBS.REVIEW:
                return this.submissionService.handleSubmissionReview(
                    job.data as JobMap[typeof SUBMISSIONS_JOBS.REVIEW],
                    bullMqJobId,
                );
            default:
                throw new Error(`No handler for job name: ${job.name}`);
    }
    }

    private resolveJobId(job: Job): string {
        if (job.id === undefined || job.id === null) {
            throw new Error('BullMQ job id is missing');
        }

        return String(job.id);
    }
}