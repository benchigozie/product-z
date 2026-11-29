import { describe, it, expect, vi, beforeEach } from 'vitest';

import { InspectionService } from '../inspection.service.js';

describe('InspectionService', () => {
  let service: InspectionService;
  let repo: any;

  beforeEach(() => {
    repo = {
      getAvailability: vi.fn(),
      replaceAvailability: vi.fn(),
      getAvailabilityExceptions: vi.fn(),
      findActiveInspectionsForAgent: vi.fn(),
      findById: vi.fn(),
      findReviewByInspectionId: vi.fn(),
      findActiveForRequesterAndProperty: vi.fn(),
      createInspection: vi.fn(),
      updateStatus: vi.fn(),
      createReview: vi.fn(),
      findListingById: vi.fn(),
    };
    service = new InspectionService(repo);
  });

  // ---------- book ----------

  it('book rejects when listing is not ACTIVE', async () => {
    repo.findListingById.mockResolvedValue({
      id: 'l1',
      propertyId: 'p1',
      createdByUserId: 'u2',
      status: 'DRAFT',
    });

    await expect(
      service.book('u1', {
        listingId: 'l1',
        scheduledAt: '2030-01-01T10:00:00Z',
      }),
    ).rejects.toThrow(/not active/);
  });

  it('book rejects on own listing', async () => {
    repo.findListingById.mockResolvedValue({
      id: 'l1',
      propertyId: 'p1',
      createdByUserId: 'u1',
      status: 'ACTIVE',
    });

    await expect(
      service.book('u1', {
        listingId: 'l1',
        scheduledAt: '2030-01-01T10:00:00Z',
      }),
    ).rejects.toThrow(/own listing/);
  });

  it('book rejects past dates', async () => {
    repo.findListingById.mockResolvedValue({
      id: 'l1',
      propertyId: 'p1',
      createdByUserId: 'u2',
      status: 'ACTIVE',
    });

    await expect(
      service.book('u1', {
        listingId: 'l1',
        scheduledAt: '2020-01-01T10:00:00Z',
      }),
    ).rejects.toThrow(/must be in the future/);
  });

  it('book rejects when already has active inspection', async () => {
    repo.findListingById.mockResolvedValue({
      id: 'l1',
      propertyId: 'p1',
      createdByUserId: 'u2',
      status: 'ACTIVE',
    });
    repo.getAvailability.mockResolvedValue([
      { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' },
    ]);
    repo.findActiveForRequesterAndProperty.mockResolvedValue({ id: 'i0' });

    // 2030-01-07 is a Monday
    const monday = '2030-01-07T10:00:00+01:00';

    await expect(
      service.book('u1', { listingId: 'l1', scheduledAt: monday }),
    ).rejects.toThrow(/already have an active inspection/);
  });

  // ---------- start / complete ----------

  it('start requires SCHEDULED', async () => {
    repo.findById.mockResolvedValue({
      id: 'i1',
      requesterId: 'u1',
      status: 'COMPLETED',
    });

    await expect(service.start('u1', 'i1')).rejects.toThrow(
      /Cannot start from status/,
    );
  });

  it('complete requires STARTED', async () => {
    repo.findById.mockResolvedValue({
      id: 'i1',
      requesterId: 'u1',
      status: 'SCHEDULED',
    });

    await expect(service.complete('u1', 'i1', {})).rejects.toThrow(
      /Cannot complete from status/,
    );
  });

  // ---------- getSlots ----------

  describe('getSlots', () => {
    it('returns empty slots when agent has no availability', async () => {
      repo.getAvailability.mockResolvedValue([]);

      const result = await service.getSlots('a1', {
        days: 14,
        slotMinutes: 60,
      });

      expect(result.slots).toEqual([]);
      expect(result.agentId).toBe('a1');
      expect(result.timezone).toBe('Africa/Lagos');
    });

    it('expands a Monday 09:00-11:00 template into two windows', async () => {
      repo.getAvailability.mockResolvedValue([
        { dayOfWeek: 1, startTime: '09:00', endTime: '11:00' },
      ]);
      repo.getAvailabilityExceptions.mockResolvedValue(new Set());
      repo.findActiveInspectionsForAgent.mockResolvedValue([]);

      // 400 days → at least one full week's worth of Mondays
      const result = await service.getSlots('a1', {
        days: 400,
        slotMinutes: 60,
      });

      // Two windows per Monday
      expect(result.slots.length).toBeGreaterThanOrEqual(2);
      const first = result.slots[0];
      expect(first.start).toMatch(/T09:00:00/);
      expect(first.end).toMatch(/T10:00:00/);
      expect(first.available).toBe(true);
    });

    it('honours availability exceptions by skipping the whole day', async () => {
      repo.getAvailability.mockResolvedValue([
        { dayOfWeek: 1, startTime: '09:00', endTime: '11:00' },
      ]);
      // Exclude every date in the range — result should be empty
      repo.getAvailabilityExceptions.mockResolvedValue(
        new Set(
          Array.from({ length: 400 }, (_, i) => {
            const d = new Date();
            d.setUTCDate(d.getUTCDate() + i);
            return d.toISOString().slice(0, 10);
          }),
        ),
      );
      repo.findActiveInspectionsForAgent.mockResolvedValue([]);

      const result = await service.getSlots('a1', {
        days: 400,
        slotMinutes: 60,
      });

      expect(result.slots).toEqual([]);
    });
  });
});