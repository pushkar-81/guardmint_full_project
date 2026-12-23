import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): { ok: true; service: string } {
    return { ok: true, service: 'guardmint' };
  }
}
