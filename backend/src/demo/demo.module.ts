import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { CourseAccessModule } from '../course-access/course-access.module';
import { DemoController } from './demo.controller';
import { DemoService } from './demo.service';

@Module({
  imports: [AuthModule, CourseAccessModule],
  controllers: [DemoController],
  providers: [DemoService],
})
export class DemoModule {}
