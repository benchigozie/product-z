export type ListingKind = 'RENT' | 'SALE';

export type PropertyType =
  | 'ESTATE' | 'COMPOUND' | 'BUILDING' | 'HOUSE' | 'APARTMENT'
  | 'HOSTEL' | 'UNIT' | 'SHOP' | 'OFFICE' | 'WAREHOUSE' | 'LAND';

export type PricePeriod = 'MONTHLY' | 'YEARLY' | 'TOTAL';

export type AuditCategory = {
  score: number;
  label: string;
};

import { apiFetch } from "@/lib/api";

export type ListingBrowseItem = {
  id: string;
  kind: ListingKind;
  title: string;
  displayLocation: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
  publishedAt: string | null;
  price: {
    amount: number;      // whole naira
    currency: string;
    period: PricePeriod;
    years: number | null;
  } | null;
  hasInspectionFee: boolean;
  primaryPhotoUrl: string | null;
  isVerified: boolean;
  lastAuditedAt: string | null;
  hasWalkthrough: boolean;
  auditScore: number | null;
  auditBreakdown: {
    power: AuditCategory | null;
    water: AuditCategory | null;
    floodRisk: AuditCategory | null;
  } | null;
  residentAuditCount: number;
};

export type ListingBrowseResult = {
  items: ListingBrowseItem[];
  nextCursor: string | null;
};

export type ListingDetail = {
  id: string;
  propertyId: string;
  createdByUserId: string;
  kind: ListingKind;
  status: string;
  title: string;
  description: string | null;
  displayLocation: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
  features: unknown;
  publishedAt: string | null;
  price: {
    amount: number;
    currency: string;
    period: PricePeriod;
    years: number | null;
  } | null;
  fees: Array<{
    id: string;
    type: string;
    amount: number;
    currency: string;
    notes: string | null;
  }>;
  media: Array<{
    id: string;
    mediaId: string;
    sortOrder: number;
    url: string;
    caption: string | null;
  }>;
  intelligence: {
    overall: { score?: number };
    categories: {
      power?: { score: number; label: string };
      water?: { score: number; label: string };
      floodRisk?: { score: number; label: string };
      flooding?: { score: number; label: string };
    };
  } | null;
  observations: Array<{
    id: string;
    category: string;
    description: string | null;
    observedAt: string;
  }>;
  verification: {
    id: string;
    recordingUrl: string | null;
    publishedAt: string | null;
  } | null;

  creator: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    idVerificationStatus: 'NOT_STARTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
    roleOnProperty: 'LANDLORD' | 'AGENT' | 'TENANT' | null;
    roleVerified: boolean;
  } | null;
};

export function getListing(id: string): Promise<ListingDetail> {
  return apiFetch<ListingDetail>(`/listings/${id}`);
}

export type CreateListingInput = {
  propertyId?: string;
  propertyType?: string;
  countryId?: string;
  stateId?: string;
  address?: string;
  kind: 'RENT' | 'SALE';
  title: string;
  description?: string;
  displayLocation: string;
  bedrooms?: number;
  bathrooms?: number;
  sizeSqm?: number;
  features?: string[];
  price: { amountNaira: number; currency: string; period: 'MONTHLY' | 'YEARLY' | 'TOTAL' };
  mediaIds?: string[];
};

export type UserPropertyRole = {
  role: 'LANDLORD' | 'AGENT' | 'TENANT' | null;
  verified: boolean;
  canPublish: boolean;
  idVerificationStatus: string;
};