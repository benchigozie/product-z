import { ListingCard } from './ListingCard';
import type { ListingBrowseItem } from '@/types/listing';

export function ListingGrid({ listings }: { listings: ListingBrowseItem[] }) {
  if (listings.length === 0) {
    return (
      <div className="rounded-3xl border border-outline-color bg-white p-12 text-center">
        <p className="text-sm font-semibold text-primary-text">
          No listings match your filters
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-secondary-text">
          Try widening your price range, removing property types, or searching
          a different area.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}