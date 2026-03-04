import { Module } from '@nestjs/common';

import { AccessModule } from '../access/access.module';
import { AuthModule } from '../auth/auth.module';
import { ModulesController } from './modules.controller';
import { ModulesService } from './modules.service';

@Module({
  imports: [AuthModule, AccessModule],
  controllers: [ModulesController],
  providers: [ModulesService],
})
export class ModulesModule {}
