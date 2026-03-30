import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma, ReviewerOutput } from '@prisma/client';
import { Queue } from 'bullmq';

import { AccessService } from '../access/access.service';
import { getBullMqConfig } from '../bullmq/bullmq.config';
import { SUBMISSIONS_JOBS, SUBMISSIONS_QUEUE } from '../contracts/job.constants';
import { PlannerService } from '../planner/planner.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewerService } from '../reviewer/reviewer.service';
import type { ReviewResponseDto } from './dto/review-response.dto';
import { SubmissionRateLimitService } from './submission-rate-limit.service';
import type { SubmissionPlanJob, SubmissionReviewJob } from '../contracts/job.types';

type EnqueueSubmissionJobResponse = {
  jobId: string;
  status: 'queued';
};

@Injectable()
export class SubmissionsService {
  private readonly bullMqConfig = getBullMqConfig();

  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
    private readonly plannerService: PlannerService,
    private readonly reviewerService: ReviewerService,
    private readonly rateLimitService: SubmissionRateLimitService,
    @InjectQueue(SUBMISSIONS_QUEUE)
    private readonly submissionsQueue: Queue,
  ) {}

  async enqueueSubmissionPlan(
    userId: string,
    submissionId: string,
    force = false,
    role?: string,
  ): Promise<EnqueueSubmissionJobResponse> {
    await this.getOwnedSubmission(userId, submissionId, role);
    this.rateLimitService.assertWithinLimit(userId, 'plan');

    const payload: SubmissionPlanJob = {
      userId,
      submissionId,
      force,
      role,
    };

    return this.enqueueSubmissionJob(SUBMISSIONS_JOBS.PLAN, payload);
  }

  async enqueueSubmissionReview(
    userId: string,
    submissionId: string,
    force = false,
    role?: string,
  ): Promise<EnqueueSubmissionJobResponse> {
    await this.getOwnedSubmission(userId, submissionId, role);
    this.rateLimitService.assertWithinLimit(userId, 'review');

    const payload: SubmissionReviewJob = {
      userId,
      submissionId,
      force,
      role,
    };

    return this.enqueueSubmissionJob(SUBMISSIONS_JOBS.REVIEW, payload);
  }

  async handleSubmissionPlan(data: SubmissionPlanJob, bullMqJobId: string) {
    if (!data?.userId || !data?.submissionId) {
      await this.markFailed(bullMqJobId, 'Invalid job payload for submissions plan');
      throw new NotFoundException('Invalid job payload for submissions plan');
    }

    await this.markProcessing(bullMqJobId);

    try {
      const plan = await this.generatePlan(
        data.userId,
        data.submissionId,
        data.force,
        data.role,
      );
      await this.markCompleted(bullMqJobId);
      return plan;
    } catch (error) {
      await this.markFailed(bullMqJobId, this.toErrorMessage(error));
      throw error;
    }
  }

  async handleSubmissionReview(data: SubmissionReviewJob, bullMqJobId: string) {
    if (!data?.userId || !data?.submissionId) {
      await this.markFailed(bullMqJobId, 'Invalid job payload for submissions review');
      throw new NotFoundException('Invalid job payload for submissions review');
    }

    await this.markProcessing(bullMqJobId);

    try {
      const review = await this.generateReview(
        data.userId,
        data.submissionId,
        data.force,
        data.role,
      );
      await this.markCompleted(bullMqJobId);
      return review;
    } catch (error) {
      await this.markFailed(bullMqJobId, this.toErrorMessage(error));
      throw error;
    }
  }

  private async generatePlan(userId: string, submissionId: string, force = false, role?: string) {
    const submission = await this.getOwnedSubmission(userId, submissionId, role);

    if (submission.plannerOutput && !force) {
      return {
        planMarkdown: submission.plannerOutput.planMarkdown,
      };
    }

    const generated = await this.plannerService.generatePlan({
      specMarkdown: submission.specMarkdown,
    });

    const plannerOutput = submission.plannerOutput
      ? await this.prisma.plannerOutput.update({
          where: {
            submissionId: submission.id,
          },
          data: {
            planMarkdown: generated.planMarkdown,
            model: generated.model,
            promptVersion: generated.promptVersion,
          },
        })
      : await this.prisma.plannerOutput.create({
          data: {
            submissionId: submission.id,
            planMarkdown: generated.planMarkdown,
            model: generated.model,
            promptVersion: generated.promptVersion,
          },
        });

    return {
      planMarkdown: plannerOutput.planMarkdown,
    };
  }

  private async generateReview(userId: string, submissionId: string, force = false, role?: string) {
    const submission = await this.getOwnedSubmission(userId, submissionId, role);

    if (submission.reviewerOutput && !force) {
      return {
        review: this.mapReview(submission.reviewerOutput),
      };
    }

    const generated = await this.reviewerService.generateReview({
      rubricMarkdown: submission.task.rubricMarkdown,
      specMarkdown: submission.specMarkdown,
      planMarkdown: submission.plannerOutput?.planMarkdown,
    });

    const reviewerOutput = submission.reviewerOutput
      ? await this.prisma.reviewerOutput.update({
          where: {
            submissionId: submission.id,
          },
          data: {
            scorePercent: generated.review.scorePercent,
            summary: generated.review.summary,
            issuesJson: generated.review.issues,
            suggestionsJson: generated.review.suggestions,
            ambiguitiesJson: generated.review.ambiguities,
            missingRequirementsJson: generated.review.missingRequirements,
            strongPointsJson: generated.review.strongPoints,
            rawJson: generated.rawJson,
            model: generated.model,
            promptVersion: generated.promptVersion,
          },
        })
      : await this.prisma.reviewerOutput.create({
          data: {
            submissionId: submission.id,
            scorePercent: generated.review.scorePercent,
            summary: generated.review.summary,
            issuesJson: generated.review.issues,
            suggestionsJson: generated.review.suggestions,
            ambiguitiesJson: generated.review.ambiguities,
            missingRequirementsJson: generated.review.missingRequirements,
            strongPointsJson: generated.review.strongPoints,
            rawJson: generated.rawJson,
            model: generated.model,
            promptVersion: generated.promptVersion,
          },
        });

    return {
      review: this.mapReview(reviewerOutput),
    };
  }

  private async getOwnedSubmission(userId: string, submissionId: string, role?: string) {
    const submission = await this.prisma.taskSubmission.findFirst({
      where: {
        id: submissionId,
        userId,
      },
      include: {
        task: {
          select: {
            id: true,
            rubricMarkdown: true,
          },
        },
        plannerOutput: true,
        reviewerOutput: true,
      },
    });

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    await this.accessService.assertTaskReadAccess(userId, submission.task.id, role);

    return submission;
  }

  private mapReview(reviewerOutput: ReviewerOutput): ReviewResponseDto {
    return {
      scorePercent: reviewerOutput.scorePercent,
      summary: reviewerOutput.summary,
      issues: reviewerOutput.issuesJson as ReviewResponseDto['issues'],
      ambiguities:
        reviewerOutput.ambiguitiesJson as ReviewResponseDto['ambiguities'],
      missingRequirements:
        reviewerOutput.missingRequirementsJson as ReviewResponseDto['missingRequirements'],
      strongPoints:
        reviewerOutput.strongPointsJson as ReviewResponseDto['strongPoints'],
      suggestions:
        reviewerOutput.suggestionsJson as ReviewResponseDto['suggestions'],
    };
  }

  private async enqueueSubmissionJob(
    jobName: (typeof SUBMISSIONS_JOBS)[keyof typeof SUBMISSIONS_JOBS],
    payload: SubmissionPlanJob | SubmissionReviewJob,
  ): Promise<EnqueueSubmissionJobResponse> {
    const backgroundJob = await this.prisma.backgroundJob.create({
      data: {
        queue: SUBMISSIONS_QUEUE,
        jobName,
        payload: payload as unknown as Prisma.InputJsonValue,
        bullMqJobId: null,
        status: 'queued',
      },
    });

    const jobId = backgroundJob.id;

    await this.prisma.backgroundJob.update({
      where: {
        id: backgroundJob.id,
      },
      data: {
        bullMqJobId: jobId,
      },
    });

    try {
      const job = await this.submissionsQueue.add(jobName, payload, {
        jobId,
        attempts: this.normalizedAttempts(),
        backoff: {
          type: 'exponential',
          delay: this.normalizedBackoffMs(),
        },
      });

      if (job.id === undefined || job.id === null) {
        throw new Error('BullMQ job id is missing');
      }

      return {
        jobId: String(job.id),
        status: 'queued',
      };
    } catch (error) {
      await this.prisma.backgroundJob.update({
        where: {
          id: backgroundJob.id,
        },
        data: {
          status: 'failed',
          failedAt: new Date(),
          errorMessage: this.toErrorMessage(error),
        },
      });

      throw error;
    }
  }

  private async markProcessing(bullMqJobId: string): Promise<void> {
    await this.prisma.backgroundJob.updateMany({
      where: {
        bullMqJobId,
      },
      data: {
        status: 'processing',
        startedAt: new Date(),
        failedAt: null,
        completedAt: null,
        errorMessage: null,
      },
    });
  }

  private async markCompleted(bullMqJobId: string): Promise<void> {
    await this.prisma.backgroundJob.updateMany({
      where: {
        bullMqJobId,
      },
      data: {
        status: 'completed',
        completedAt: new Date(),
        errorMessage: null,
      },
    });
  }

  private async markFailed(bullMqJobId: string, errorMessage: string): Promise<void> {
    await this.prisma.backgroundJob.updateMany({
      where: {
        bullMqJobId,
      },
      data: {
        status: 'failed',
        failedAt: new Date(),
        errorMessage,
      },
    });
  }

  private normalizedAttempts(): number {
    const attempts = this.bullMqConfig.job.attempts;
    if (!Number.isFinite(attempts) || attempts < 1) {
      return 3;
    }
    return Math.floor(attempts);
  }

  private normalizedBackoffMs(): number {
    const backoff = this.bullMqConfig.job.backoff;
    if (!Number.isFinite(backoff) || backoff < 0) {
      return 5000;
    }
    return Math.floor(backoff);
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message.slice(0, 1000);
    }

    return 'Background job failed';
  }
}
