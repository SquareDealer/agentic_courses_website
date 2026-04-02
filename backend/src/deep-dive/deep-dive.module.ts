import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AccessModule } from '../access/access.module';
import { AuthModule } from '../auth/auth.module';
import { BullMqUtils } from '../bullmq/bullmq.utils';
import { DEEP_DIVE_QUEUE } from '../contracts/job.constants';
import { LlmModule } from '../llm/llm.module';
import { DeepDiveController } from './deep-dive.controller';
import { DeepDiveProcessor } from './deep-dive.processor';
import { DeepDiveService } from './deep-dive.service';
import { DEEP_DIVE_GENERATION_SERVICE } from './generation/deep-dive-generation.service';
import { LlmDeepDiveGenerationService } from './generation/llm-deep-dive-generation.service';

@Module({
  imports: [AuthModule, AccessModule, LlmModule, BullModule.registerQueue({ name: DEEP_DIVE_QUEUE })],
  controllers: [DeepDiveController],
  providers: [
    BullMqUtils,
    DeepDiveService,
    DeepDiveProcessor,
    LlmDeepDiveGenerationService,
    {
      provide: DEEP_DIVE_GENERATION_SERVICE,
      useExisting: LlmDeepDiveGenerationService,
    },
  ],
})
export class DeepDiveModule {}
