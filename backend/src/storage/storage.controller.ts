import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthGuard, type AuthedRequest } from '../auth/auth.guard.js';
import { StorageService } from './storage.service.js';

@Controller('storage/evidence')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Post('upload')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @Req() req: AuthedRequest,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Body() body: { path?: string },
  ) {
    try {
      if (!file || !body.path) throw new Error('File and path are required');
      await this.storage.upload(req.user!, body.path, file.buffer, file.mimetype);
      return { data: { path: body.path }, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : 'Upload failed' } };
    }
  }

  @Post('signed-url')
  @UseGuards(AuthGuard)
  async signed(@Req() req: AuthedRequest, @Body() body: { path?: string; expiresIn?: number }) {
    try {
      if (!body.path) throw new Error('Path is required');
      const signedUrl = await this.storage.signedUrl(req.user!, body.path, body.expiresIn ?? 10);
      return { data: { signedUrl }, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : 'Could not sign URL' } };
    }
  }

  @Post('remove')
  @UseGuards(AuthGuard)
  async remove(@Req() req: AuthedRequest, @Body() body: { paths?: string[] }) {
    try {
      await this.storage.remove(req.user!, body.paths ?? []);
      return { data: {}, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : 'Delete failed' } };
    }
  }

  @Get('file')
  async file(
    @Query('path') path: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    try {
      const file = await this.storage.readSigned(path, Number(exp), sig);
      res.setHeader('content-type', file.contentType);
      res.send(file.bytes);
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'Could not open file');
    }
  }
}
