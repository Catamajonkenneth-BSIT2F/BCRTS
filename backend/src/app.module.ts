import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { DocumentTypesModule } from './document-types/document-types.module.js';
import { DocumentRequestsModule } from './document-requests/document-requests.module.js';
import { RequestStatusHistoryModule } from './request-status-history/request-status-history.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { MigrationService } from './common/migrations/migration.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '3306')),
        username: config.get<string>('DB_USERNAME', 'root'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_DATABASE', 'barangay_document_db'),
        autoLoadEntities: true,
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'false') === 'true',
        timezone: 'Z',
      }),
    }),
    AuthModule,
    UsersModule,
    DocumentTypesModule,
    DocumentRequestsModule,
    RequestStatusHistoryModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [AppService, MigrationService],
})
export class AppModule {}
