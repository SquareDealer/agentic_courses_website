import { Injectable } from '@nestjs/common';

import { getBullMqConfig } from './bullmq.config';

@Injectable()
export class BullMqUtils {
  private readonly bullMqConfig = getBullMqConfig();

  normalizedAttempts(): number {
    const attempts = this.bullMqConfig.job.attempts;
    if (!Number.isFinite(attempts) || attempts < 1) {
      return 3;
    }

    return Math.floor(attempts);
  }

  normalizedBackoffMs(): number {
    const backoff = this.bullMqConfig.job.backoff;
    if (!Number.isFinite(backoff) || backoff < 0) {
      return 5000;
    }

    return Math.floor(backoff);
  }

  toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message.slice(0, 1000);
    }

    return 'Background job failed';
  }
}
