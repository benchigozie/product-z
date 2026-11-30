import type { Temporal } from '@js-temporal/polyfill';

export type ReportTargetType = 'LISTING' | 'AGENT' | 'PROPERTY' | 'USER';

export type ReportReason =
  | 'MISREPRESENTATION'
  | 'FRAUD'
  | 'SPAM'
  | 'INAPPROPRIATE_CONTENT'
  | 'DUPLICATE_LISTING'
  | 'OTHER';

export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export type ReportRow = {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reporterId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  resolvedByUserId: string | null;
  resolutionNotes: string | null;
  resolvedAt: Temporal.Instant | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
};