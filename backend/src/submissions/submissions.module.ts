import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AccessModule } from '../access/access.module';
import { AuthModule } from '../auth/auth.module';
import { BullMqUtils } from '../bullmq/bullmq.utils';
import { SUBMISSIONS_QUEUE } from '../contracts/job.constants';
import { PlannerModule } from '../planner/planner.module';
import { ReviewerModule } from '../reviewer/reviewer.module';
import { SubmissionRateLimitService } from './submission-rate-limit.service';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsProcessor } from './submissions.processor';
import { SubmissionsService } from './submissions.service';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    PlannerModule,
    ReviewerModule,
    BullModule.registerQueue({ name: SUBMISSIONS_QUEUE }),
  ],
  controllers: [SubmissionsController],
  providers: [BullMqUtils, SubmissionsService, SubmissionRateLimitService, SubmissionsProcessor],
})
export class SubmissionsModule {}
