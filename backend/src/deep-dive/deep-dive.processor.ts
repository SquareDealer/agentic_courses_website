import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { DEEP_DIVE_JOBS, DEEP_DIVE_QUEUE } from '../contracts/job.constants';
import type { JobMap } from '../contracts/job.map';
import { DeepDiveService } from './deep-dive.service';

@Processor(DEEP_DIVE_QUEUE)
export class DeepDiveProcessor extends WorkerHost {
  constructor(private readonly deepDiveService: DeepDiveService) {
    super();
  }

  async process(job: Job<JobMap[keyof JobMap]>) {
    const bullMqJobId = this.resolveJobId(job);

    switch (job.name) {
      case DEEP_DIVE_JOBS.OPEN_ROOT:
        return this.deepDiveService.handleOpenRoot(
          job.data as JobMap[typeof DEEP_DIVE_JOBS.OPEN_ROOT],
          bullMqJobId,
        );
      case DEEP_DIVE_JOBS.OPEN_CHILD:
        return this.deepDiveService.handleOpenChild(
          job.data as JobMap[typeof DEEP_DIVE_JOBS.OPEN_CHILD],
          bullMqJobId,
        );
      default:
        throw new Error(`No handler for job name: ${job.name}`);
    }
  }

  private resolveJobId(job: Job): string {
    if (job.id === undefined || job.id === null) {
      throw new Error('BullMQ job id is missing');
    }

    return String(job.id);
  }
}
