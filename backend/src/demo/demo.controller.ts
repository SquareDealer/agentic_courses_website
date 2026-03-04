import {
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { AuthGuard } from '../common/guards/auth.guard';
import { DemoService } from './demo.service';

@Controller('courses/:courseId/demo')
@UseGuards(AuthGuard)
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  @Post('start')
  async startDemo(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.demoService.startDemo(user.id, courseId);
  }
}
