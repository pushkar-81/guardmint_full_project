import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ConnectorsModule } from './connectors/connectors.module.js';
import { DataModule } from './data/data.module.js';
import { DbModule } from './db/db.module.js';
import { StorageModule } from './storage/storage.module.js';

@Module({
  imports: [DbModule, AuthModule, DataModule, StorageModule, ConnectorsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
