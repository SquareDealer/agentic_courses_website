export type BullMqConfig = {
    connection: {
        host: string;
        port: number;
        password?: string;
        db: number;
    },
    worker: {
        concurrency: number;
    },
    job: {
        attempts: number;
        backoff: number;
    }
};


export function getBullMqConfig(): BullMqConfig {
  return {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT || 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      db: Number(process.env.REDIS_DB || 0),
    },
    worker: {
      concurrency: Math.max(1, Number(process.env.QUEUE_CONCURRENCY || 1)),
    },
    job: {
      attempts: Number(process.env.QUEUE_ATTEMPTS || 3),
      backoff: Number(process.env.QUEUE_BACKOFF_MS || 5000),
    },
  };
}