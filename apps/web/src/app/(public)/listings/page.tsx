import Link from 'next/link';
import { Suspense } from 'react';

import { SiteHeader } from '@/components/layout/SiteHeader';
import { LoadMoreListings } from '@/components/listings/LoadMoreListings';
import { ListingsFilterSidebar } from '@/components/listings/ListingsFilterSidebar';
import { ListingsHeader } from '@/components/listings/ListingsHeader';
import { browseListings, type BrowseParams } from '@/lib/listings';
import { StatePersistence } from '@/components/listings/StatePersistence';

export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  kind?: string;
  propertyType?: string;
  bedrooms?: string;
  minPriceNaira?: string;
  maxPriceNaira?: string;
  stateId?: string;
  placeId?: string;
  sort?: string;
  cursor?: string;
  limit?: string;
};

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const params: BrowseParams = {
    q: sp.q,
    kind: sp.kind === 'RENT' || sp.kind === 'SALE' ? sp.kind : 'RENT',
    propertyType: sp.propertyType,
    bedrooms: sp.bedrooms ? Number(sp.bedrooms) : undefined,
    minPriceNaira: sp.minPriceNaira ? Number(sp.minPriceNaira) : undefined,
    maxPriceNaira: sp.maxPriceNaira ? Number(sp.maxPriceNaira) : undefined,
    stateId: sp.stateId,
    placeId: sp.placeId,
    sort: 'newest',
    limit: 12,
  };

  let result = { items: [], nextCursor: null } as Awaited<ReturnType<typeof browseListings>>;
  let error: string | null = null;

  try {
    result = await browseListings(params);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load listings';
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="mx-auto w-full max-w-7xl px-4">
          
          {/* New Dynamic Header, Search, and Location */}
          <Suspense fallback={<div className="h-40" />}>
            <ListingsHeader />
          </Suspense>

          {/* Layout: sidebar + grid */}
          <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
            
            <Suspense fallback={<div className="h-32" />}>
              <ListingsFilterSidebar />
              <StatePersistence />
            </Suspense>

            <div>
              {error && (
                <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              {result.items.length === 0 && !error ? (
                <div className="rounded-3xl border border-outline-color bg-white p-12 text-center">
                  <p className="text-sm font-semibold text-primary-text">
                    No listings match your filters
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-secondary-text">
                    Try clearing filters or searching a different area.
                  </p>
                  <Link
                    href="/listings"
                    className="mt-6 inline-block rounded-full border border-outline-color px-5 py-2.5 text-sm font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary"
                  >
                    Clear filters
                  </Link>
                </div>
              ) : (
                <LoadMoreListings
                  initialItems={result.items}
                  initialCursor={result.nextCursor}
                  params={params}
                />
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}