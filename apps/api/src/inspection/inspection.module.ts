import { Module } from '@nestjs/common';

import { InspectionController } from './inspection.controller.js';
import { InspectionService } from './inspection.service.js';
import { InspectionRepository } from './inspection.repository.js';
import { SessionModule } from '../session/session.module.js';

@Module({
  imports: [SessionModule],
  controllers: [InspectionController],
  providers: [InspectionService, InspectionRepository],
  exports: [InspectionService],
})
export class InspectionModule {}