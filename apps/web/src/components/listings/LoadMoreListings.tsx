'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';

import { browseListings, type BrowseParams } from '@/lib/listings';
import { ListingCard } from './ListingCard';
import type { ListingBrowseItem } from '@/types/listing';

type Props = {
  initialItems: ListingBrowseItem[];
  initialCursor: string | null;
  params: BrowseParams;
};

export function LoadMoreListings({ initialItems, initialCursor, params }: Props) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await browseListings({ ...params, cursor });
      setItems((prev) => [...prev, ...result.items]);
      setCursor(result.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load more');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {error && (
        <p className="text-center text-sm text-red-500">{error}</p>
      )}

      {cursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-outline-color bg-white px-5 py-2.5 text-sm font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
}