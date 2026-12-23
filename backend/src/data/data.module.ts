import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DataController } from './data.controller.js';
import { DataService } from './data.service.js';

@Module({
  imports: [AuthModule],
  controllers: [DataController],
  providers: [DataService],
  exports: [DataService],
})
export class DataModule {}
