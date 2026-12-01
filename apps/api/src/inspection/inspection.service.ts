import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { Temporal as TemporalRuntime } from '@js-temporal/polyfill';
  import type { Temporal } from '@js-temporal/polyfill';
  
  import { InspectionRepository } from './inspection.repository.js';
  import type { SetAvailabilityDto } from './dto/set-availability.dto.js';
  import type { BookInspectionDto } from './dto/book-inspection.dto.js';
  import type { CompleteInspectionDto } from './dto/complete-inspection.dto.js';
  import type { CancelInspectionDto } from './dto/cancel-inspection.dto.js';
  import type {
    AvailabilitySlot,
    InspectionDetail,
    InspectionRow,
  } from './types/inspection-result.type.js';
  import type { AgentSlotsResult, BookableSlot } from './types/inspection-result.type.js';
  
  @Injectable()
  export class InspectionService {
    constructor(private readonly repo: InspectionRepository) {}
  
    // ---------- Availability ----------
  
    async getAvailability(agentId: string) {
      return this.repo.getAvailability(agentId);
    }
  
    async setAvailability(userId: string, dto: SetAvailabilityDto) {
      const slots: AvailabilitySlot[] = dto.slots.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      }));
  
      // Basic sanity: endTime > startTime
      for (const s of slots) {
        if (s.startTime >= s.endTime) {
          throw new BadRequestException(
            `Slot ${s.startTime}-${s.endTime} has endTime <= startTime`,
          );
        }
      }
  
      await this.repo.replaceAvailability(userId, slots);
      return { slots };
    }
  
    // ---------- Booking ----------
  
    async book(userId: string, dto: BookInspectionDto): Promise<InspectionDetail> {
      const listing = await this.repo.findListingById(dto.listingId);
      if (!listing) throw new NotFoundException('Listing not found');
  
      const listingTyped = listing as {
        id: string;
        propertyId: string;
        createdByUserId: string;
        status: string;
      };
  
      if (listingTyped.status !== 'ACTIVE') {
        throw new ConflictException('Listing is not active');
      }
      if (listingTyped.createdByUserId === userId) {
        throw new ForbiddenException('Cannot inspect your own listing');
      }
  
      const scheduledAt = TemporalRuntime.Instant.from(dto.scheduledAt);
      if (TemporalRuntime.Instant.compare(scheduledAt, TemporalRuntime.Now.instant()) <= 0) {
        throw new BadRequestException('scheduledAt must be in the future');
      }
  
      // Validate against the agent's availability: does the requested time fall
      // inside one of the agent's weekday slots?
      const slots = await this.repo.getAvailability(listingTyped.createdByUserId);
      if (slots.length === 0) {
        throw new ConflictException('Agent has no availability set');
      }
  
      const localDateTime = scheduledAt.toZonedDateTimeISO('Africa/Lagos');
      const matches = slots.some((slot) => {
        if (slot.dayOfWeek !== localDateTime.dayOfWeek % 7) return false;
        const timeStr = `${String(localDateTime.hour).padStart(2, '0')}:${String(localDateTime.minute).padStart(2, '0')}`;
        return timeStr >= slot.startTime && timeStr < slot.endTime;
      });
  
      if (!matches) {
        throw new BadRequestException(
          'Requested time is outside the agent\'s availability',
        );
      }
  
      // One active inspection per (requester, property)
      const existing = await this.repo.findActiveForRequesterAndProperty(
        userId,
        listingTyped.propertyId,
      );
      if (existing) {
        throw new ConflictException(
          'You already have an active inspection for this property',
        );
      }
  
      const inspection = await this.repo.createInspection({
        propertyId: listingTyped.propertyId,
        listingId: listingTyped.id,
        requesterId: userId,
        inspectorId: listingTyped.createdByUserId,
        scheduledAt,
      });
  
      return this.getById(inspection.id);
    }
  
    // ---------- Read ----------
  
    async getById(id: string): Promise<InspectionDetail> {
      const inspection = await this.repo.findById(id);
      if (!inspection) throw new NotFoundException('Inspection not found');
      const review = await this.repo.findReviewByInspectionId(id);
      return { ...inspection, review };
    }
  
    // ---------- Transitions ----------
  
    async start(userId: string, id: string): Promise<InspectionDetail> {
      const inspection = await this.repo.findById(id);
      if (!inspection) throw new NotFoundException('Inspection not found');
      if (inspection.requesterId !== userId) {
        throw new ForbiddenException('Only the requester can start the inspection');
      }
      if (inspection.status !== 'SCHEDULED') {
        throw new ConflictException(
          `Cannot start from status ${inspection.status}`,
        );
      }
  
      await this.repo.updateStatus(id, 'STARTED', {
        startedAt: TemporalRuntime.Now.instant(),
      });
      return this.getById(id);
    }
  
    async complete(
      userId: string,
      id: string,
      dto: CompleteInspectionDto,
    ): Promise<InspectionDetail> {
      const inspection = await this.repo.findById(id);
      if (!inspection) throw new NotFoundException('Inspection not found');
      if (inspection.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can complete the inspection',
        );
      }
      if (inspection.status !== 'STARTED') {
        throw new ConflictException(
          `Cannot complete from status ${inspection.status}`,
        );
      }
  
      await this.repo.updateStatus(id, 'COMPLETED', {
        completedAt: TemporalRuntime.Now.instant(),
      });
  
      if (dto.agentRating !== undefined) {
        await this.repo.createReview({
          inspectionId: id,
          agentRating: dto.agentRating,
          agentText: dto.agentText,
          propertyRating: dto.propertyRating,
          propertyText: dto.propertyText,
        });
      }
  
      return this.getById(id);
    }
  
    async cancel(
      userId: string,
      id: string,
      dto: CancelInspectionDto,
    ): Promise<InspectionDetail> {
      const inspection = await this.repo.findById(id);
      if (!inspection) throw new NotFoundException('Inspection not found');
  
      if (
        inspection.requesterId !== userId &&
        inspection.inspectorId !== userId
      ) {
        throw new ForbiddenException('Not a party to this inspection');
      }
      if (
        inspection.status !== 'SCHEDULED' &&
        inspection.status !== 'STARTED'
      ) {
        throw new ConflictException(
          `Cannot cancel from status ${inspection.status}`,
        );
      }
  
      await this.repo.updateStatus(id, 'CANCELLED', {
        cancelledAt: TemporalRuntime.Now.instant(),
        cancelledByUserId: userId,
        cancelReason: dto.reason ?? null,
      });
  
      return this.getById(id);
    }

    async getSlots(
        agentId: string,
        opts: { days: number; slotMinutes: number },
      ): Promise<AgentSlotsResult> {
        const TIMEZONE = 'Africa/Lagos';
      
        const template = await this.repo.getAvailability(agentId);
        if (template.length === 0) {
          return { agentId, timezone: TIMEZONE, slots: [] };
        }
      
        const now = TemporalRuntime.Now.instant();
        const todayLocal = now.toZonedDateTimeISO(TIMEZONE).toPlainDate();
        const endDate = todayLocal.add({ days: opts.days });
      
        // Exceptions and existing bookings
        const exceptionSet = await this.repo.getAvailabilityExceptions(
          agentId,
          todayLocal.toString(),
          endDate.toString(),
        );
        const bookings = await this.repo.findActiveInspectionsForAgent(agentId);
      
        // Normalise bookings to { startInstant, endInstant } assuming slotMinutes duration
        const bookedRanges = bookings
          .filter((b) => b.scheduledAt != null)
          .map((b) => {
            const start = TemporalRuntime.Instant.from(
              typeof b.scheduledAt === 'string'
                ? b.scheduledAt
                : (b.scheduledAt as { toString(): string }).toString(),
            );
            return {
              start,
              end: start.add({ minutes: opts.slotMinutes }),
            };
          });
      
        const slots: BookableSlot[] = [];
      
        // Iterate every day in [today, endDate)
        let cursor = todayLocal;
        while (TemporalRuntime.PlainDate.compare(cursor, endDate) < 0) {
          const jsDow = cursor.dayOfWeek % 7; // 1-7 (Mon-Sun) → 0-6 (Sun-Sat)
          const daySlots = template.filter((t) => t.dayOfWeek === jsDow);
      
          if (daySlots.length > 0 && !exceptionSet.has(cursor.toString())) {
            for (const slot of daySlots) {
              const dayStart = cursor.toZonedDateTime({
                timeZone: TIMEZONE,
                plainTime: TemporalRuntime.PlainTime.from(slot.startTime),
              });
              const dayEnd = cursor.toZonedDateTime({
                timeZone: TIMEZONE,
                plainTime: TemporalRuntime.PlainTime.from(slot.endTime),
              });
      
              // Step through the slot in slotMinutes increments
              let windowStart = dayStart;
              while (
                TemporalRuntime.ZonedDateTime.compare(
                  windowStart.add({ minutes: opts.slotMinutes }),
                  dayEnd,
                ) <= 0
              ) {
                const windowEnd = windowStart.add({ minutes: opts.slotMinutes });
                const startInstant = windowStart.toInstant();
                const endInstant = windowEnd.toInstant();
      
                // Skip past windows
                if (TemporalRuntime.Instant.compare(startInstant, now) > 0) {
                  // Skip if it overlaps an existing booking
                  const overlaps = bookedRanges.some(
                    (r) =>
                      TemporalRuntime.Instant.compare(startInstant, r.end) < 0 &&
                      TemporalRuntime.Instant.compare(endInstant, r.start) > 0,
                  );
      
                  slots.push({
                    start: windowStart.toString(),
                    end: windowEnd.toString(),
                    available: !overlaps,
                  });
                }
      
                windowStart = windowEnd;
              }
            }
          }
      
          cursor = cursor.add({ days: 1 });
        }
      
        return { agentId, timezone: TIMEZONE, slots };
      }
  }