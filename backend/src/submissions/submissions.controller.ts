import {
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { AuthGuard } from '../common/guards/auth.guard';
import { SubmissionsService } from './submissions.service';

@Controller('submissions')
@UseGuards(AuthGuard)
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post(':submissionId/plan')
  @HttpCode(202)
  async generatePlan(
    @Param('submissionId', new ParseUUIDPipe()) submissionId: string,
    @CurrentUser() user: AuthUser,
    @Query('force') force?: string,
  ) {
    return this.submissionsService.enqueueSubmissionPlan(
      user.id,
      submissionId,
      force === 'true',
      user.role,
    );
  }

  @Post(':submissionId/review')
  @HttpCode(202)
  async generateReview(
    @Param('submissionId', new ParseUUIDPipe()) submissionId: string,
    @CurrentUser() user: AuthUser,
    @Query('force') force?: string,
  ) {
    return this.submissionsService.enqueueSubmissionReview(
      user.id,
      submissionId,
      force === 'true',
      user.role,
    );
  }
}
