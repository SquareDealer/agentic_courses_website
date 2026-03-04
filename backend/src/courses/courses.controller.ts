import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';

import { CoursesService } from './courses.service';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  async listPublishedCourses() {
    return this.coursesService.listPublishedCourses();
  }

  @Get(':courseId')
  async getPublishedCourseById(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.coursesService.getPublishedCourseById(courseId);
  }
}
