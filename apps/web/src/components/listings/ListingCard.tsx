import Link from 'next/link';
import {
  CheckCircle2,
  MapPin,
  BedDouble,
  Bath,
  Ruler,
  Bookmark,
  PlayCircle,
} from 'lucide-react';

import { formatNairaShort } from '@/lib/price';
import type { ListingBrowseItem } from '@/types/listing';

export function ListingCard({ listing }: { listing: ListingBrowseItem }) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group block overflow-hidden rounded-3xl border border-outline-color bg-white transition-all hover:border-primary/40 hover:shadow-lg p-1.5"
    >
      {/* Photo */}
      <div className="relative aspect-[4/3] overflow-hidden bg-primary-soft rounded-2xl">
        {listing.primaryPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.primaryPhotoUrl}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-secondary-text">
            No photo
          </div>
        )}

        {/* Top Left: Verification & Date */}
        <div className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2">
          {listing.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm backdrop-blur">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </span>
          )}
          {listing.lastAuditedAt && (
            <span className="rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-primary-text shadow-sm backdrop-blur">
              {formatListedDate(listing.lastAuditedAt)}
            </span>
          )}
        </div>

        {/* Bottom Left: Walkthrough */}
        {listing.hasWalkthrough && (
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              <PlayCircle className="h-3 w-3" />
              virtual inspection report
            </span>
          </div>
        )}

        {/* Bottom Right: Bookmark */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault(); // Stop the Link navigation
            // TODO: Wire up add to interests
          }}
          className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur transition-colors hover:bg-black/40"
          aria-label="Add to interests"
        >
          <Bookmark className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-3.5">
        {/* Title + Price */}
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-base font-semibold leading-tight text-primary-text line-clamp-2">
            {listing.title}
          </h3>
          {listing.price && (
            <div className="shrink-0 text-right">
              <p className="text-base font-bold text-primary-text">
                {formatNairaShort(listing.price.amount)}
              </p>
              <p className="text-[11px] text-secondary-text">
                {pricePeriodSuffix(listing.price.period)}
              </p>
            </div>
          )}
        </div>

        {/* Location */}
        <p className="mt-2 flex items-center gap-1 text-sm text-secondary-text">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{listing.displayLocation}</span>
        </p>

        {/* Beds / baths / size */}
        <div className="mt-4 inline-flex items-center gap-3 rounded-full border border-outline-color px-3 py-1.5 text-xs bg-primary/5 font-medium text-primary-text">
          {listing.bedrooms !== null && (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5 text-secondary-text" />
              {listing.bedrooms} bed{listing.bedrooms === 1 ? '' : 's'}
            </span>
          )}
          {listing.bathrooms !== null && (
            <span className="inline-flex items-center gap-1">
              <Bath className="h-3.5 w-3.5 text-secondary-text" />
              {listing.bathrooms} bath{listing.bathrooms === 1 ? '' : 's'}
            </span>
          )}
          {listing.sizeSqm !== null && (
            <span className="inline-flex items-center gap-1">
              <Ruler className="h-3.5 w-3.5 text-secondary-text" />
              {listing.sizeSqm} sqm
            </span>
          )}
        </div>

        {/* Arya Score */}
        {listing.auditScore !== null && (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-primary/5 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Arya Score
              </p>
              <p className="text-xs text-secondary-text">Based on resident observations</p>
            </div>
            <p className="text-lg font-bold text-primary">
              {listing.auditScore.toFixed(1)}
              <span className="text-xs font-medium text-secondary-text"> / 10</span>
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-outline-color pt-4">
          <p className="text-xs text-secondary-text">
            {listing.residentAuditCount > 0
              ? `${listing.residentAuditCount} resident observation${listing.residentAuditCount === 1 ? '' : 's'}`
              : 'No observations yet'}
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors group-hover:text-primary-dark">
            View record →
          </span>
        </div>
      </div>
    </Link>
  );
}

function pricePeriodSuffix(period: string) {
  if (period === 'MONTHLY') return '/ month';
  if (period === 'YEARLY') return '/ year';
  return 'total';
}

function formatListedDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  // Only show year if it's not the current year
  const options: Intl.DateTimeFormatOptions =
    d.getFullYear() === now.getFullYear()
      ? { month: 'short' }
      : { month: 'short', year: 'numeric' };

  return `Listed ${d.toLocaleDateString('en-NG', options)}`;
}