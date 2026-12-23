import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { OptionalAuthGuard, type AuthedRequest } from '../auth/auth.guard.js';
import { DataService } from './data.service.js';
import type { DataQuery } from './query.types.js';

@Controller('data')
export class DataController {
  constructor(private readonly data: DataService) {}

  @Post('query')
  @UseGuards(OptionalAuthGuard)
  query(@Req() req: AuthedRequest, @Body() body: DataQuery) {
    return this.data.run(body, req.user ?? null);
  }
}
