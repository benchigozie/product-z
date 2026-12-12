import type { Temporal } from '@js-temporal/polyfill';

export type ListingKind = 'RENT' | 'SALE';
export type ListingStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'PAUSED'
  | 'PENDING_REVIEW'
  | 'FILLED'
  | 'EXPIRED'
  | 'WITHDRAWN';

export type PricePeriod = 'MONTHLY' | 'YEARLY' | 'TOTAL';

export type PropertyType =
  | 'ESTATE' | 'COMPOUND' | 'BUILDING' | 'HOUSE' | 'APARTMENT'
  | 'HOSTEL' | 'UNIT' | 'SHOP' | 'OFFICE' | 'WAREHOUSE' | 'LAND';

export type FeeType =
  | 'LEGAL' | 'CAUTION' | 'SERVICE_CHARGE' | 'AGENCY' | 'INSPECTION_FEE' | 'OTHER';

export type ListingRow = {
  id: string;
  propertyId: string;
  createdByUserId: string;
  kind: ListingKind;
  status: ListingStatus;
  title: string;
  description: string | null;
  displayLocation: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
  features: unknown;
  inspectionFeeDiscouraged: boolean;
  publishedAt: Temporal.Instant | null;
  expiresAt: Temporal.Instant | null;
  flaggedAt: Temporal.Instant | null;
  flaggedByUserId: string | null;
  flagReason: string | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
  deletedAt: Temporal.Instant | null;
};

export type ListingPriceRow = {
  id: string;
  listingId: string;
  amount: number;
  currency: string;
  period: PricePeriod;
  years: number | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
};

export type ListingFeeRow = {
  id: string;
  listingId: string;
  type: string;
  amount: number;
  currency: string;
  notes: string | null;
  createdAt: Temporal.Instant;
};

export type ListingMediaRow = {
  id: string;
  listingId: string;
  mediaId: string;
  sortOrder: number;
  caption: string | null;
  createdAt: Temporal.Instant;
  url: string; // Added: we need the actual URL for the frontend
};

export type IntelligenceRow = {
  id: string;
  propertyId: string | null;
  status: string;
  overall: unknown;
  categories: unknown;
  considerations: unknown;
  computedAt: Temporal.Instant | null;
};

export type ObservationRow = {
  id: string;
  category: string;
  description: string | null;
  observedAt: Temporal.Instant;
  userId: string | null;
};

export type VerificationRow = {
  id: string;
  recordingUrl: string | null;
  publishedAt: Temporal.Instant | null;
  recordingDurationSeconds: number | null;
};

export type ListingDetail = ListingRow & {
  price: ListingPriceRow | null;
  fees: ListingFeeRow[];
  media: ListingMediaRow[];
  intelligence: IntelligenceRow | null;
  observations: ObservationRow[];
  verification: VerificationRow | null;
  creator: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    idVerificationStatus: string;
    roleOnProperty: 'LANDLORD' | 'AGENT' | 'TENANT' | null;
    roleVerified: boolean;
  } | null;
  property?: {
    id: string;
    name: string | null;
    propertyType: string;
    address: string | null;
    street: string | null;
    houseNumber: string | null;
    unitIdentifier: string | null;
    landmark: string | null;
    stateId: string;
    placeId: string | null;
  } | null;
};

export type ListingBrowseItem = {
  id: string;
  kind: ListingKind;
  title: string;
  displayLocation: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
  price: {
    amount: number;
    currency: string;
    period: PricePeriod;
    years: number | null;
  } | null;
  hasInspectionFee: boolean;
  primaryPhotoUrl: string | null;
  publishedAt: Temporal.Instant | null;
  isVerified: boolean;
  lastAuditedAt: Temporal.Instant | null;
  hasWalkthrough: boolean;
  auditScore: number | null;
  auditBreakdown: {
    power: { score: number; label: string } | null;
    water: { score: number; label: string } | null;
    floodRisk: { score: number; label: string } | null;
  } | null;
  residentAuditCount: number;
};

export type ListingBrowseResult = {
  items: ListingBrowseItem[];
  nextCursor: string | null;
};