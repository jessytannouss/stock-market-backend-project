import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CmsController } from './cms.controller';
import { CmsService } from './cms.service';
import { CmsUser, CmsUserSchema } from './schemas/cms-user.schema';
import { AuditLog, AuditLogSchema } from './schemas/audit-log.schema';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CmsUser.name, schema: CmsUserSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
    NotificationsModule,
  ],
  controllers: [CmsController],
  providers: [CmsService],
  exports: [CmsService, MongooseModule],
})
export class CmsModule {}
