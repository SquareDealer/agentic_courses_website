import { Injectable, NotFoundException } from '@nestjs/common';
import type { ReviewerOutput } from '@prisma/client';

import { AccessService } from '../access/access.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import type { ReviewResponseDto } from '../submissions/dto/review-response.dto';
import type { SubmitTaskDto } from './dto/submit-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
    private readonly mediaService: MediaService,
  ) {}

  async getTaskById(userId: string, taskId: string, role?: string) {
    await this.accessService.assertTaskReadAccess(userId, taskId, role);

    const task = await this.prisma.task.findUnique({
      where: {
        id: taskId,
      },
      select: {
        id: true,
        moduleId: true,
        title: true,
        taskType: true,
        promptMarkdown: true,
        rubricMarkdown: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return {
      ...task,
      media: await this.mediaService.getResolvedTaskMedia(taskId),
    };
  }

  async submitTask(userId: string, taskId: string, input: SubmitTaskDto, role?: string) {
    await this.accessService.assertTaskReadAccess(userId, taskId, role);

    const submission = await this.prisma.taskSubmission.create({
      data: {
        taskId,
        userId,
        specMarkdown: input.specMarkdown,
      },
      select: {
        id: true,
      },
    });

    return {
      submissionId: submission.id,
    };
  }

  async getLatestSubmission(userId: string, taskId: string, role?: string) {
    await this.accessService.assertTaskReadAccess(userId, taskId, role);

    const submission = await this.prisma.taskSubmission.findFirst({
      where: {
        taskId,
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        plannerOutput: true,
        reviewerOutput: true,
      },
    });

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    return {
      submission: {
        id: submission.id,
        taskId: submission.taskId,
        userId: submission.userId,
        specMarkdown: submission.specMarkdown,
        createdAt: submission.createdAt,
      },
      plan: submission.plannerOutput
        ? {
            planMarkdown: submission.plannerOutput.planMarkdown,
            model: submission.plannerOutput.model,
            promptVersion: submission.plannerOutput.promptVersion,
            createdAt: submission.plannerOutput.createdAt,
          }
        : undefined,
      review: submission.reviewerOutput
        ? this.mapReview(submission.reviewerOutput)
        : undefined,
    };
  }

  private mapReview(reviewerOutput: ReviewerOutput): ReviewResponseDto & {
    model: string;
    promptVersion: string;
    createdAt: Date;
  } {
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
      model: reviewerOutput.model,
      promptVersion: reviewerOutput.promptVersion,
      createdAt: reviewerOutput.createdAt,
    };
  }
}
