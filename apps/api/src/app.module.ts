import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma.module.js';
import { PropertyModule } from './property/property.module.js';
import { PlaceModule } from './place/place.module.js';
import { CountryModule } from './country/country.module.js';
import { StateModule } from './state/state.module.js';
import { PropertyRelationshipModule } from './property-relationship/property-relationship.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ObservationModule } from './observation/observation.module.js';
import { IntelligenceModule } from './intelligence/intelligence.module.js';
import { IntelligenceAdminModule } from './intelligence/admin/intelligence-admin.module.js';
import { IntelligenceQueueModule } from './intelligence/queue/intelligence-queue.module.js';
import { IntelligenceDevelopmentModule } from './intelligence/development/intelligence-development.module.js';
import { QueueRootModule } from './intelligence/queue/queue-root.module.js';
import { VerificationReportModule } from './verification-report/verification-report.module.js';
import { MediaModule } from './media/media.module.js';
import { ListingModule } from './listing/listing.module.js';
import { MatchModule } from './match/match.module.js';
import { OpsModule } from './ops/ops.module.js';
import { InspectionModule } from './inspection/inspection.module.js';
import { ReportModule } from './report/report.module.js';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    PropertyModule,
    PlaceModule,
    CountryModule,
    StateModule,
    PropertyRelationshipModule,
    AuthModule,
    ObservationModule,
    IntelligenceModule,
    IntelligenceAdminModule,
    IntelligenceQueueModule,
    IntelligenceDevelopmentModule,
    QueueRootModule,
    VerificationReportModule,
    MediaModule,
    ListingModule,
    MatchModule,
    ListingModule,
    OpsModule,
    InspectionModule,
    ReportModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}