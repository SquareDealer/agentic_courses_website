import { Module } from '@nestjs/common';

import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CoursesModule } from './courses/courses.module';
import { DemoModule } from './demo/demo.module';
import { ModulesModule } from './modules/modules.module';
import { TasksModule } from './tasks/tasks.module';
import { SubmissionsModule } from './submissions/submissions.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { MediaModule } from './media/media.module';
import { DeepDiveModule } from './deep-dive/deep-dive.module';
import { BullModule } from '@nestjs/bullmq';
import { getBullMqConfig } from './bullmq/bullmq.config';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    BullModule.forRoot(getBullMqConfig()),
    AdminModule,
    CoursesModule,
    DemoModule,
    ModulesModule,
    TasksModule,
    SubmissionsModule,
    MediaModule,
    DeepDiveModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
