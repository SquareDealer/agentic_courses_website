import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthGuard } from '../common/guards/auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { GrantCourseAccessDto } from './dto/grant-course-access.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { UpdateModuleDto } from './dto/update-module.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  async listUsers() {
    return this.adminService.listUsers();
  }

  @Get('courses')
  async listCourses() {
    return this.adminService.listCourses();
  }

  @Get('courses/:courseId')
  async getCourseById(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.adminService.getCourseById(courseId);
  }

  @Post('courses')
  async createCourse(@Body() input: CreateCourseDto) {
    return this.adminService.createCourse(input);
  }

  @Patch('courses/:courseId')
  async updateCourse(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Body() input: UpdateCourseDto,
  ) {
    return this.adminService.updateCourse(courseId, input);
  }

  @Delete('courses/:courseId')
  @HttpCode(204)
  async deleteCourse(@Param('courseId', new ParseUUIDPipe()) courseId: string) {
    await this.adminService.deleteCourse(courseId);
  }

  @Post('courses/:courseId/modules')
  async createModule(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Body() input: CreateModuleDto,
  ) {
    return this.adminService.createModule(courseId, input);
  }

  @Get('modules/:moduleId')
  async getModuleById(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
  ) {
    return this.adminService.getModuleById(moduleId);
  }

  @Patch('modules/:moduleId')
  async updateModule(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() input: UpdateModuleDto,
  ) {
    return this.adminService.updateModule(moduleId, input);
  }

  @Delete('modules/:moduleId')
  @HttpCode(204)
  async deleteModule(@Param('moduleId', new ParseUUIDPipe()) moduleId: string) {
    await this.adminService.deleteModule(moduleId);
  }

  @Post('modules/:moduleId/tasks')
  async createTask(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() input: CreateTaskDto,
  ) {
    return this.adminService.createTask(moduleId, input);
  }

  @Patch('tasks/:taskId')
  async updateTask(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @Body() input: UpdateTaskDto,
  ) {
    return this.adminService.updateTask(taskId, input);
  }

  @Delete('tasks/:taskId')
  @HttpCode(204)
  async deleteTask(@Param('taskId', new ParseUUIDPipe()) taskId: string) {
    await this.adminService.deleteTask(taskId);
  }

  @Post('course-access')
  async grantCourseAccess(
    @CurrentUser() user: AuthUser,
    @Body() input: GrantCourseAccessDto,
  ) {
    return this.adminService.grantCourseAccess(user.id, input);
  }

  @Delete('course-access/:userId/:courseId')
  @HttpCode(204)
  async revokeCourseAccess(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    await this.adminService.revokeCourseAccess(userId, courseId);
  }
}
