import { apiFetch } from './api';
import type { ListingBrowseResult, ListingDetail } from '@/types/listing';

export type BrowseParams = {
  q?: string;
  kind?: 'RENT' | 'SALE';
  propertyType?: string;
  bedrooms?: number;
  minPriceNaira?: number;
  maxPriceNaira?: number;
  stateId?: string;
  placeId?: string;
  sort?: 'newest';
  cursor?: string;
  limit?: number;
};

export function browseListings(
  params: BrowseParams,
): Promise<ListingBrowseResult> {
  const qs = new URLSearchParams();

  if (params.q) qs.set('q', params.q);
  if (params.kind) qs.set('kind', params.kind);
  if (params.propertyType) qs.set('propertyType', params.propertyType);
  if (params.bedrooms !== undefined)
    qs.set('bedrooms', String(params.bedrooms));
  if (params.minPriceNaira !== undefined)
    qs.set('minPriceNaira', String(params.minPriceNaira));
  if (params.maxPriceNaira !== undefined)
    qs.set('maxPriceNaira', String(params.maxPriceNaira));
  if (params.stateId) qs.set('stateId', params.stateId);
  if (params.placeId) qs.set('placeId', params.placeId);
  if (params.sort) qs.set('sort', params.sort);
  if (params.cursor) qs.set('cursor', params.cursor);
  if (params.limit) qs.set('limit', String(params.limit));

  const query = qs.toString();
  return apiFetch<ListingBrowseResult>(
    query ? `/listings?${query}` : '/listings',
  );
}

export function getListing(id: string): Promise<ListingDetail> {
  return apiFetch<ListingDetail>(`/listings/${id}`);
}