import { Module } from '@nestjs/common';

import { CourseAccessService } from './course-access.service';

@Module({
  providers: [CourseAccessService],
  exports: [CourseAccessService],
})
export class CourseAccessModule {}
