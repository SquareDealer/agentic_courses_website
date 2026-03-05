import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { AuthGuard } from '../common/guards/auth.guard';
import { SubmitTaskDto } from './dto/submit-task.dto';
import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(AuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get(':taskId')
  async getTaskById(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.getTaskById(user.id, taskId, user.role);
  }

  @Post(':taskId/submit')
  async submitTask(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @CurrentUser() user: AuthUser,
    @Body() input: SubmitTaskDto,
  ) {
    return this.tasksService.submitTask(user.id, taskId, input, user.role);
  }

  @Get(':taskId/submissions/latest')
  async getLatestSubmission(
    @Param('taskId', new ParseUUIDPipe()) taskId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.getLatestSubmission(user.id, taskId, user.role);
  }
}
