import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from '../auth/auth.guard.js';
import { ConnectorsService } from './connectors.service.js';

@Controller('connectors')
@UseGuards(AuthGuard)
export class ConnectorsController {
  constructor(private readonly connectors: ConnectorsService) {}

  @Get('readiness')
  readiness() {
    return this.connectors.readiness();
  }

  @Post('collect')
  collect(
    @Req() req: AuthedRequest,
    @Body()
    body: {
      connectorKey: string;
      orgId: string;
      caseId: string;
      environment?: string;
      grantedScopes?: string[];
    },
  ) {
    return this.connectors.collect(req.user!, body);
  }
}
