import { Module } from '@nestjs/common';

import { LlmModule } from '../llm/llm.module';
import { ReviewerService } from './reviewer.service';

@Module({
  imports: [LlmModule],
  providers: [ReviewerService],
  exports: [ReviewerService],
})
export class ReviewerModule {}
