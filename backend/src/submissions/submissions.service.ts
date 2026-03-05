import { Injectable, NotFoundException } from '@nestjs/common';

import type { ReviewerOutput } from '@prisma/client';

import { AccessService } from '../access/access.service';
import { PlannerService } from '../planner/planner.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewerService } from '../reviewer/reviewer.service';
import type { ReviewResponseDto } from './dto/review-response.dto';
import { SubmissionRateLimitService } from './submission-rate-limit.service';

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
    private readonly plannerService: PlannerService,
    private readonly reviewerService: ReviewerService,
    private readonly rateLimitService: SubmissionRateLimitService,
  ) {}

  async generatePlan(userId: string, submissionId: string, force = false, role?: string) {
    const submission = await this.getOwnedSubmission(userId, submissionId, role);

    if (submission.plannerOutput && !force) {
      return {
        planMarkdown: submission.plannerOutput.planMarkdown,
      };
    }

    this.rateLimitService.assertWithinLimit(userId, 'plan');

    const generated = await this.plannerService.generatePlan({
      taskPromptMarkdown: submission.task.promptMarkdown,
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

  async generateReview(userId: string, submissionId: string, force = false, role?: string) {
    const submission = await this.getOwnedSubmission(userId, submissionId, role);

    if (submission.reviewerOutput && !force) {
      return {
        review: this.mapReview(submission.reviewerOutput),
      };
    }

    this.rateLimitService.assertWithinLimit(userId, 'review');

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
            promptMarkdown: true,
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
}
