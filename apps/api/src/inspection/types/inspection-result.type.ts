import type { Temporal } from '@js-temporal/polyfill';

export type InspectionStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'STARTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type InspectorKind = 'LISTING_AGENT' | 'PRODUCT_Z_AGENT';

export type InspectionRow = {
  id: string;
  propertyId: string;
  listingId: string;
  requesterId: string;
  inspectorId: string;
  inspectorKind: InspectorKind;
  status: InspectionStatus;
  scheduledAt: Temporal.Instant | null;
  startedAt: Temporal.Instant | null;
  completedAt: Temporal.Instant | null;
  cancelledAt: Temporal.Instant | null;
  cancelledByUserId: string | null;
  cancelReason: string | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
};

export type InspectionReviewRow = {
  id: string;
  inspectionId: string;
  agentRating: number;
  agentText: string | null;
  propertyRating: number | null;
  propertyText: string | null;
  createdAt: Temporal.Instant;
};

export type InspectionDetail = InspectionRow & {
  review: InspectionReviewRow | null;
};

export type AvailabilitySlot = {
  startTime: string;  // "09:00"
  endTime: string;    // "10:00"
  dayOfWeek: number;  // 0-6
};

export type BookableSlot = {
    start: string;      // ISO 8601 with offset, e.g. "2030-01-07T09:00:00+01:00"
    end: string;        // same
    available: boolean;
  };
  
  export type AgentSlotsResult = {
    agentId: string;
    timezone: string;
    slots: BookableSlot[];
  };