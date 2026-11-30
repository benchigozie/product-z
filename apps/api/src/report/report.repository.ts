import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import type {
  ReportReason,
  ReportRow,
  ReportStatus,
  ReportTargetType,
} from './types/report-result.type.js';
import type { Temporal } from '@js-temporal/polyfill';

@Injectable()
export class ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    targetType: ReportTargetType;
    targetId: string;
    reporterId: string;
    reason: ReportReason;
    details?: string;
  }): Promise<ReportRow> {
    return this.prisma.db.orm.public.Report.create({
      targetType: data.targetType,
      targetId: data.targetId,
      reporterId: data.reporterId,
      reason: data.reason,
      details: data.details ?? null,
      status: 'OPEN',
    }) as Promise<ReportRow>;
  }

  async findById(id: string): Promise<ReportRow | null> {
    return this.prisma.db.orm.public.Report
      .where({ id })
      .first() as Promise<ReportRow | null>;
  }

  async list(params: {
    status?: ReportStatus;
    targetType?: ReportTargetType;
    limit: number;
    offset: number;
  }): Promise<ReportRow[]> {
    let query = this.prisma.db.orm.public.Report;

    if (params.status) {
      query = query.where({ status: params.status });
    }
    if (params.targetType) {
      query = query.where({ targetType: params.targetType });
    }

    const rows = await query
      .orderBy((r) => r.createdAt.desc())
      .limit(params.limit)
      .offset(params.offset)
      .all();

    return rows as ReportRow[];
  }

  async resolve(
    id: string,
    data: {
      outcome: 'RESOLVED' | 'DISMISSED';
      resolvedByUserId: string;
      notes?: string;
      resolvedAt: Temporal.Instant;
    },
  ): Promise<ReportRow | null> {
    return this.prisma.db.orm.public.Report
      .where({ id })
      .update({
        status: data.outcome,
        resolvedByUserId: data.resolvedByUserId,
        resolutionNotes: data.notes ?? null,
        resolvedAt: data.resolvedAt,
      }) as Promise<ReportRow | null>;
  }
}