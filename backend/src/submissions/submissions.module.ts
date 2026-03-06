import { Module } from '@nestjs/common';

import { AccessModule } from '../access/access.module';
import { AuthModule } from '../auth/auth.module';
import { PlannerModule } from '../planner/planner.module';
import { ReviewerModule } from '../reviewer/reviewer.module';
import { SubmissionRateLimitService } from './submission-rate-limit.service';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';

@Module({
  imports: [AuthModule, AccessModule, PlannerModule, ReviewerModule],
  controllers: [SubmissionsController],
  providers: [SubmissionsService, SubmissionRateLimitService],
})
export class SubmissionsModule {}
