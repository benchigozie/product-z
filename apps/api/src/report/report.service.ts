import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { Temporal as TemporalRuntime } from '@js-temporal/polyfill';
  
  import { ReportRepository } from './report.repository.js';
  import { PrismaService } from '../prisma.service.js';
  import type { CreateReportDto } from './dto/create-report.dto.js';
  import type { ListReportsDto } from './dto/list-reports.dto.js';
  import type { ResolveReportDto } from './dto/resolve-report.dto.js';
  import type { ReportRow } from './types/report-result.type.js';
  
  @Injectable()
  export class ReportService {
    constructor(
      private readonly repo: ReportRepository,
      private readonly prisma: PrismaService,
    ) {}
  
    async create(reporterId: string, dto: CreateReportDto): Promise<ReportRow> {
      // Verify the target exists. This is a cheap sanity check that prevents
      // orphan reports from typo'd IDs.
      await this.assertTargetExists(dto.targetType, dto.targetId);
  
      // One open report per (reporter, targetType, targetId) — prevents spam
      // from a single user re-reporting the same item.
      const existing = await this.prisma.db.orm.public.Report
        .where({
          reporterId,
          targetType: dto.targetType,
          targetId: dto.targetId,
        })
        .where((r) => r.status.eq('OPEN'))
        .first();
  
      if (existing) {
        throw new ConflictException('You already have an open report for this');
      }
  
      return this.repo.create({
        targetType: dto.targetType,
        targetId: dto.targetId,
        reporterId,
        reason: dto.reason,
        details: dto.details,
      });
    }
  
    async list(dto: ListReportsDto): Promise<ReportRow[]> {
      return this.repo.list({
        status: dto.status,
        targetType: dto.targetType,
        limit: dto.limit ?? 50,
        offset: dto.offset ?? 0,
      });
    }
  
    async resolve(
      userId: string,
      id: string,
      dto: ResolveReportDto,
    ): Promise<ReportRow> {
      const report = await this.repo.findById(id);
      if (!report) throw new NotFoundException('Report not found');
  
      if (report.status !== 'OPEN' && report.status !== 'UNDER_REVIEW') {
        throw new ConflictException(
          `Cannot resolve from status ${report.status}`,
        );
      }
  
      const updated = await this.repo.resolve(id, {
        outcome: dto.outcome,
        resolvedByUserId: userId,
        notes: dto.notes,
        resolvedAt: TemporalRuntime.Now.instant(),
      });
  
      if (!updated) throw new NotFoundException('Report not found');
      return updated;
    }
  
    private async assertTargetExists(
      targetType: string,
      targetId: string,
    ): Promise<void> {
      let found = false;
      switch (targetType) {
        case 'LISTING':
          found = !!(await this.prisma.db.orm.public.Listing
            .where({ id: targetId })
            .first());
          break;
        case 'PROPERTY':
          found = !!(await this.prisma.db.orm.public.Property
            .where({ id: targetId })
            .first());
          break;
        case 'USER':
        case 'AGENT':
          found = !!(await this.prisma.db.orm.public.User
            .where({ id: targetId })
            .first());
          break;
        default:
          throw new BadRequestException('Unknown targetType');
      }
      if (!found) {
        throw new NotFoundException(
          `${targetType} with id ${targetId} not found`,
        );
      }
    }
  }