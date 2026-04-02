import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { AuthGuard } from '../common/guards/auth.guard';
import { DeepDiveService } from './deep-dive.service';
import { OpenChildRequestDto } from './dto/open-child-request.dto';
import { OpenRootRequestDto } from './dto/open-root-request.dto';

@Controller()
@UseGuards(AuthGuard)
export class DeepDiveController {
  constructor(private readonly deepDiveService: DeepDiveService) {}

  @Post('deep-dive/open-root')
  @HttpCode(202)
  async openRoot(
    @CurrentUser() user: AuthUser,
    @Body() input: OpenRootRequestDto,
  ) {
    return this.deepDiveService.enqueueOpenRoot(user, input);
  }

  @Post('deep-dive/open-child')
  @HttpCode(202)
  async openChild(
    @CurrentUser() user: AuthUser,
    @Body() input: OpenChildRequestDto,
  ) {
    return this.deepDiveService.enqueueOpenChild(user, input);
  }

  @Get('deep-dive/jobs/:jobId')
  async getDeepDiveJobStatus(
    @CurrentUser() user: AuthUser,
    @Param('jobId', new ParseUUIDPipe()) jobId: string,
  ) {
    return this.deepDiveService.getDeepDiveJobStatus(user, jobId);
  }

  @Get('knowledge-node/:nodeId')
  async getKnowledgeNode(
    @CurrentUser() user: AuthUser,
    @Param('nodeId', new ParseUUIDPipe()) nodeId: string,
  ) {
    return this.deepDiveService.getKnowledgeNode(user, nodeId);
  }

  @Get('knowledge-tree/:rootNodeId')
  async getKnowledgeTree(
    @CurrentUser() user: AuthUser,
    @Param('rootNodeId', new ParseUUIDPipe()) rootNodeId: string,
  ) {
    return this.deepDiveService.getKnowledgeTree(user, rootNodeId);
  }
}
