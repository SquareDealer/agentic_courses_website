
export function normalizedAttempts( bullMqConfig: any ): number {
    const attempts = bullMqConfig.job.attempts;
    if (!Number.isFinite(attempts) || attempts < 1) {
        return 3;
    }
    return Math.floor(attempts);
}

export function normalizedBackoffMs( bullMqConfig: any ): number {
    const backoff = bullMqConfig.job.backoff;
    if (!Number.isFinite(backoff) || backoff < 0) {
        return 5000;
    }
        return Math.floor(backoff);
}

export function toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message.slice(0, 1000);
    }

    return 'Background job failed';
}