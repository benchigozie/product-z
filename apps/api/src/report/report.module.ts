import { Module } from '@nestjs/common';

import { ReportController } from './report.controller.js';
import { ReportService } from './report.service.js';
import { ReportRepository } from './report.repository.js';
import { SessionModule } from '../session/session.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [SessionModule, AuthModule, UserModule],
  controllers: [ReportController],
  providers: [ReportService, ReportRepository],
  exports: [ReportService],
})
export class ReportModule {}