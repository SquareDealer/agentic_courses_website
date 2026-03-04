import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'course-product-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
