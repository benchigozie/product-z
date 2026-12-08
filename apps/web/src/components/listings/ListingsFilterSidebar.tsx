'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { startTransition } from 'react'; // 

const PROPERTY_TYPES = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'HOUSE', label: 'House' },
  { value: 'FLAT', label: 'Flat' },
  { value: 'DUPLEX', label: 'Duplex' },
  { value: 'SEMI_DETACHED', label: 'Semi-detached' },
  { value: 'DETACHED', label: 'Detached' },
  { value: 'BUNGALOW', label: 'Bungalow' },
  { value: 'TERRACE', label: 'Terrace' },
  { value: 'SHOP', label: 'Shop' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'WAREHOUSE', label: 'Warehouse' },
  { value: 'LAND', label: 'Land' },
];

const BACKEND_TYPES: Record<string, string> = {
  APARTMENT: 'APARTMENT',
  HOUSE: 'HOUSE',
  DUPLEX: 'HOUSE',
  SEMI_DETACHED: 'HOUSE',
  DETACHED: 'HOUSE',
  BUNGALOW: 'HOUSE',
  TERRACE: 'HOUSE',
  FLAT: 'APARTMENT',
  SHOP: 'SHOP',
  OFFICE: 'OFFICE',
  WAREHOUSE: 'WAREHOUSE',
  LAND: 'LAND',
};

const BEDROOM_OPTIONS = [
  { value: undefined, label: 'Any' },
  { value: 1, label: '1+' },
  { value: 2, label: '2+' },
  { value: 3, label: '3+' },
  { value: 4, label: '4+' },
  { value: 5, label: '5+' },
] as const;

export function ListingsFilterSidebar() {
  const router = useRouter();
  const sp = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  const kind = (sp.get('kind') as 'RENT' | 'SALE' | null) ?? 'RENT';
  const bedroomsParam = sp.get('bedrooms');
  const bedrooms = bedroomsParam ? Number(bedroomsParam) : undefined;
  const typesCsv = sp.get('propertyType') ?? '';
  const selectedBackendTypes = typesCsv
    ? typesCsv.split(',').filter(Boolean)
    : [];

  // Reverse-map backend types → frontend chip values (may be ambiguous, e.g. HOUSE → DUPLEX/DETACHED/etc).
  // For display, we highlight the canonical chip whose backend type matches.
  const activeChips = PROPERTY_TYPES.filter((t) =>
    selectedBackendTypes.includes(BACKEND_TYPES[t.value]),
  ).map((t) => t.value);

  // remove this windows href approach
  function updateParams(updates: Record<string, string | undefined>) {
    const next = new URLSearchParams(sp.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    next.delete('cursor');
    
    // Remove the cache buster line:
    // next.set('t', Date.now().toString());  <-- DELETE THIS
    
    window.location.href = `/listings?${next.toString()}`;
  }

  function setKind(k: 'RENT' | 'SALE') {
    updateParams({ kind: k });
  }

  function setBedrooms(v: number | undefined) {
    updateParams({ bedrooms: v === undefined ? undefined : String(v) });
  }

  function toggleType(frontendValue: string) {
    const backendValue = BACKEND_TYPES[frontendValue];
    const next = new Set(selectedBackendTypes);
    if (next.has(backendValue)) {
      // Only remove if no other active frontend chip maps to the same backend
      const remaining = PROPERTY_TYPES.filter(
        (t) => t.value !== frontendValue && activeChips.includes(t.value),
      ).map((t) => BACKEND_TYPES[t.value]);
      if (!remaining.includes(backendValue)) {
        next.delete(backendValue);
      }
    } else {
      next.add(backendValue);
    }
    updateParams({
      propertyType: next.size === 0 ? undefined : Array.from(next).join(','),
    });
  }

  function clearAll() {
    router.push(`/listings?kind=${kind}`);
  }

  const filterBody = (
    <div className="space-y-6">
      {/* Kind */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Listing type
        </p>
        <div className="inline-flex rounded-full bg-background p-1">
          {(['RENT', 'SALE'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${kind === k
                  ? 'bg-primary text-white'
                  : 'text-secondary-text hover:text-primary-text'
                }`}
            >
              {k === 'RENT' ? 'For rent' : 'For sale'}
            </button>
          ))}
        </div>
      </div>

      {/* Bedrooms */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Bedrooms
        </p>
        <div className="flex flex-wrap gap-2">
          {BEDROOM_OPTIONS.map((opt) => {
            const active = bedrooms === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setBedrooms(opt.value)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${active
                    ? 'border-primary bg-primary text-white'
                    : 'border-primary-text/15 bg-white text-primary-text hover:border-primary/40'
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Property type */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Property type
        </p>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((opt) => {
            const active = activeChips.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleType(opt.value)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${active
                    ? 'border-primary bg-primary text-white'
                    : 'border-primary-text/15 bg-white text-primary-text hover:border-primary/40'
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-3xl border border-outline-color bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-primary-text">Filters</h2>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-secondary-text transition-colors hover:text-primary"
            >
              Clear all
            </button>
          </div>
          {filterBody}
        </div>
      </aside>

      {/* Mobile trigger + panel */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-outline-color bg-white px-4 py-2 text-sm font-semibold text-primary-text"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </button>

        {mobileOpen && (
          <div className="fixed inset-0 z-50">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-primary-text">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-secondary-text hover:bg-background"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterBody}
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="mt-6 w-full rounded-full bg-primary py-3 text-sm font-semibold text-white"
              >
                Show results
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}