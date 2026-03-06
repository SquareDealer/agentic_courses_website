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

import { Roles } from '../common/decorators/roles.decorator';
import { AuthGuard } from '../common/guards/auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ConfirmMediaDto } from './dto/confirm-media.dto';
import { PrepareUploadDto } from './dto/prepare-upload.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { MediaService } from './media.service';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('media/upload-url')
  async prepareUpload(@Body() input: PrepareUploadDto) {
    return this.mediaService.prepareUpload(input);
  }

  @Get('courses/:courseId/media')
  async listCourseMedia(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.mediaService.listCourseMedia(courseId);
  }

  @Post('courses/:courseId/media')
  async createCourseMedia(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Body() input: ConfirmMediaDto,
  ) {
    return this.mediaService.createCourseMedia(courseId, input);
  }

  @Patch('courses/:courseId/media/:mediaId')
  async updateCourseMedia(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
    @Body() input: UpdateMediaDto,
  ) {
    return this.mediaService.updateCourseMedia(courseId, mediaId, input);
  }

  @Delete('courses/:courseId/media/:mediaId')
  @HttpCode(204)
  async deleteCourseMedia(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ) {
    await this.mediaService.deleteCourseMedia(courseId, mediaId);
  }

  @Get('modules/:moduleId/media')
  async listModuleMedia(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
  ) {
    return this.mediaService.listModuleMedia(moduleId);
  }

  @Post('modules/:moduleId/media')
  async createModuleMedia(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() input: ConfirmMediaDto,
  ) {
    return this.mediaService.createModuleMedia(moduleId, input);
  }

  @Patch('modules/:moduleId/media/:mediaId')
  async updateModuleMedia(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
    @Body() input: UpdateMediaDto,
  ) {
    return this.mediaService.updateModuleMedia(moduleId, mediaId, input);
  }

  @Delete('modules/:moduleId/media/:mediaId')
  @HttpCode(204)
  async deleteModuleMedia(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ) {
    await this.mediaService.deleteModuleMedia(moduleId, mediaId);
  }

  @Get('tasks/:taskId/media')
  async listTaskMedia(@Param('taskId', new ParseUUIDPipe()) taskId: string) {
    return this.mediaService.listTaskMedia(taskId);
  }

  @Post('tasks/:taskId/media')
  async createTaskMedia(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @Body() input: ConfirmMediaDto,
  ) {
    return this.mediaService.createTaskMedia(taskId, input);
  }

  @Patch('tasks/:taskId/media/:mediaId')
  async updateTaskMedia(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
    @Body() input: UpdateMediaDto,
  ) {
    return this.mediaService.updateTaskMedia(taskId, mediaId, input);
  }

  @Delete('tasks/:taskId/media/:mediaId')
  @HttpCode(204)
  async deleteTaskMedia(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ) {
    await this.mediaService.deleteTaskMedia(taskId, mediaId);
  }
}
