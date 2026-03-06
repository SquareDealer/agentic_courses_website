import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminMediaController } from './admin-media.controller';
import { MediaService } from './media.service';
import { MediaStorageService } from './media-storage.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminMediaController],
  providers: [MediaService, MediaStorageService, RolesGuard],
  exports: [MediaService],
})
export class MediaModule {}
