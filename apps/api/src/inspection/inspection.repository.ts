import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import type {
  AvailabilitySlot,
  InspectionDetail,
  InspectionReviewRow,
  InspectionRow,
  InspectionStatus,
} from './types/inspection-result.type.js';

import { Temporal } from '@js-temporal/polyfill';

@Injectable()
export class InspectionRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Availability ----------

  async getAvailability(agentId: string): Promise<AvailabilitySlot[]> {
    const rows = (await this.prisma.db.orm.public.AgentAvailability
      .where({ agentId })
      .all()) as Array<{
      dayOfWeek: number;
      startTime: string;
      endTime: string;
    }>;
    return rows.map((r) => ({
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
    }));
  }

  async replaceAvailability(
    agentId: string,
    slots: AvailabilitySlot[],
  ): Promise<void> {
    await this.prisma.db.orm.public.AgentAvailability
      .where({ agentId })
      .deleteAll();
    if (slots.length === 0) return;
    await this.prisma.db.orm.public.AgentAvailability.createAll(
      slots.map((s) => ({
        agentId,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      })),
    );
  }

  // ---------- Inspections ----------

  async findById(id: string): Promise<InspectionRow | null> {
    return this.prisma.db.orm.public.Inspection
      .where({ id })
      .first() as Promise<InspectionRow | null>;
  }

  async findReviewByInspectionId(
    inspectionId: string,
  ): Promise<InspectionReviewRow | null> {
    return this.prisma.db.orm.public.InspectionReview
      .where({ inspectionId })
      .first() as Promise<InspectionReviewRow | null>;
  }

  async findActiveForRequesterAndProperty(
    requesterId: string,
    propertyId: string,
  ): Promise<InspectionRow | null> {
    return this.prisma.db.orm.public.Inspection
      .where({ requesterId, propertyId })
      .where((i) =>
        i.status.in(['SCHEDULED', 'STARTED'] as InspectionStatus[]),
      )
      .first() as Promise<InspectionRow | null>;
  }

  async createInspection(data: {
    propertyId: string;
    listingId: string;
    requesterId: string;
    inspectorId: string;
    scheduledAt: Temporal.Instant;
  }): Promise<InspectionRow> {
    return this.prisma.db.orm.public.Inspection.create({
      propertyId: data.propertyId,
      listingId: data.listingId,
      requesterId: data.requesterId,
      inspectorId: data.inspectorId,
      inspectorKind: 'LISTING_AGENT',
      status: 'SCHEDULED',
      scheduledAt: data.scheduledAt,
    }) as Promise<InspectionRow>;
  }

  async updateStatus(
    id: string,
    status: InspectionStatus,
    extra: Record<string, unknown> = {},
  ): Promise<InspectionRow | null> {
    return this.prisma.db.orm.public.Inspection
      .where({ id })
      .update({ status, ...extra }) as Promise<InspectionRow | null>;
  }

  async createReview(data: {
    inspectionId: string;
    agentRating: number;
    agentText?: string;
    propertyRating?: number;
    propertyText?: string;
  }): Promise<InspectionReviewRow> {
    return this.prisma.db.orm.public.InspectionReview.create({
      inspectionId: data.inspectionId,
      agentRating: data.agentRating,
      agentText: data.agentText ?? null,
      propertyRating: data.propertyRating ?? null,
      propertyText: data.propertyText ?? null,
    }) as Promise<InspectionReviewRow>;
  }

  async findListingById(id: string) {
    return this.prisma.db.orm.public.Listing.where({ id }).first();
  }

  async getAvailabilityExceptions(
    agentId: string,
    fromDate: string,
    toDate: string,
  ): Promise<Set<string>> {
    // date is a `date` column; store as "YYYY-MM-DD" strings
    const rows = (await this.prisma.db.orm.public.AgentAvailabilityException
      .where({ agentId })
      .all()) as Array<{ date: unknown }>;
  
    // Filter to the range in JS because `date` typed columns come back as
    // Temporal.PlainDate or a Date depending on driver; normalising here is
    // safer than guessing the driver's comparison semantics.
    const set = new Set<string>();
    for (const r of rows) {
      const s = String(r.date);
      const datePart = s.slice(0, 10); // "YYYY-MM-DD"
      if (datePart >= fromDate && datePart < toDate) {
        set.add(datePart);
      }
    }
    return set;
  }
  
  async findActiveInspectionsForAgent(
    agentId: string,
  ): Promise<Array<{ scheduledAt: unknown }>> {
    const rows = (await this.prisma.db.orm.public.Inspection
      .where({ inspectorId: agentId })
      .where((i) => i.status.eq('SCHEDULED'))
      .all()) as Array<{ scheduledAt: unknown }>;
  
    const started = (await this.prisma.db.orm.public.Inspection
      .where({ inspectorId: agentId })
      .where((i) => i.status.eq('STARTED'))
      .all()) as Array<{ scheduledAt: unknown }>;
  
    return [...rows, ...started];
  }
}