import { HttpException, Injectable } from '@nestjs/common';

@Injectable()
export class SubmissionRateLimitService {
  private readonly requests = new Map<string, number[]>();

  assertWithinLimit(userId: string, action: 'plan' | 'review') {
    const now = Date.now();
    const windowMs = 60_000;
    const maxRequests = 5;
    const key = `${userId}:${action}`;
    const recent = (this.requests.get(key) ?? []).filter(
      (timestamp) => now - timestamp < windowMs,
    );

    if (recent.length >= maxRequests) {
      this.requests.set(key, recent);
      throw new HttpException('Rate limit exceeded', 429);
    }

    recent.push(now);
    this.requests.set(key, recent);
  }
}
