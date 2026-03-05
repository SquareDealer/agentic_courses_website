import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { AuthGuard } from '../common/guards/auth.guard';
import { ModulesService } from './modules.service';

@Controller('modules')
@UseGuards(AuthGuard)
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  @Get(':moduleId')
  async getModuleById(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.modulesService.getModuleById(user.id, moduleId, user.role);
  }
}
