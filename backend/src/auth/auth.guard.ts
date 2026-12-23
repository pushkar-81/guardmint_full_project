import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';

export type AuthedRequest = Request & { user?: AuthUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Unauthorized');
    const token = header.slice('Bearer '.length).trim();
    const claims = this.auth.verify(token);
    const user = await this.auth.userById(claims.id);
    if (!user) throw new UnauthorizedException('Unauthorized');
    req.user = user;
    return true;
  }
}

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return true;
    try {
      const claims = this.auth.verify(header.slice('Bearer '.length).trim());
      const user = await this.auth.userById(claims.id);
      if (user) req.user = user;
    } catch {
      // Public routes stay public when a stale token is sent.
    }
    return true;
  }
}
