import { Module } from '@nestjs/common';

import { AccessModule } from '../access/access.module';
import { AuthModule } from '../auth/auth.module';
import { LlmModule } from '../llm/llm.module';
import { DeepDiveController } from './deep-dive.controller';
import { DeepDiveService } from './deep-dive.service';
import { DEEP_DIVE_GENERATION_SERVICE } from './generation/deep-dive-generation.service';
import { LlmDeepDiveGenerationService } from './generation/llm-deep-dive-generation.service';

@Module({
  imports: [AuthModule, AccessModule, LlmModule],
  controllers: [DeepDiveController],
  providers: [
    DeepDiveService,
    LlmDeepDiveGenerationService,
    {
      provide: DEEP_DIVE_GENERATION_SERVICE,
      useExisting: LlmDeepDiveGenerationService,
    },
  ],
})
export class DeepDiveModule {}
