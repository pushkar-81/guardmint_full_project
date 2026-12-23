import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  signUp(@Body() body: { email?: string; password?: string; full_name?: string }) {
    return this.auth.signUp(body.email ?? '', body.password ?? '', body.full_name?.trim() || null);
  }

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    return this.auth.signIn(body.email ?? '', body.password ?? '');
  }

  @Post('logout')
  logout() {
    return { error: null };
  }

  @Get('user')
  @UseGuards(AuthGuard)
  async user(@Req() req: AuthedRequest) {
    const user = req.user!;
    return {
      data: {
        user: {
          id: user.id,
          email: user.email,
          user_metadata: { full_name: user.full_name },
          identities: [{ id: user.id }],
        },
      },
      error: null,
    };
  }

  @Get('session')
  @UseGuards(AuthGuard)
  session(@Req() req: AuthedRequest) {
    const session = this.auth.sessionFor(req.user!);
    return { data: { session }, error: null };
  }

  @Patch('user')
  @UseGuards(AuthGuard)
  async updateUser(
    @Req() req: AuthedRequest,
    @Body() body: { password?: string; current_password?: string },
  ) {
    if (!body.password) return { data: { user: null }, error: { message: 'Password is required' } };
    const result = await this.auth.updatePassword(req.user!.id, body.password, body.current_password);
    if (result.error) return { data: { user: null }, error: result.error };
    return {
      data: {
        user: {
          id: req.user!.id,
          email: req.user!.email,
          user_metadata: { full_name: req.user!.full_name },
          identities: [{ id: req.user!.id }],
        },
      },
      error: null,
    };
  }

  @Post('forgot-password')
  async forgot(@Body() body: { email?: string; redirectTo?: string }) {
    await this.auth.requestReset(body.email ?? '', body.redirectTo ?? 'http://localhost:8080/reset-password');
    return { data: {}, error: null };
  }

  @Post('reset-password')
  async reset(@Body() body: { token?: string; password?: string }) {
    return this.auth.resetPassword(body.token ?? '', body.password ?? '');
  }
}
