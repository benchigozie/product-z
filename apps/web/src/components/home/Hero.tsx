'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';

import { HeroListingCard } from './HeroListingCard';
import {
  HeroFilters,
  type HeroFilterState,
  type PropertyTypeFilter,
} from './HeroFilters';
import { parsePriceToKobo } from '@/lib/price';

const EMPTY_FILTERS: HeroFilterState = {
    kind: 'RENT',
    propertyTypes: [],
    minPriceInput: '',
    maxPriceInput: '',
  };

// Map frontend-rich types to backend enum values.
const TYPE_TO_BACKEND: Record<PropertyTypeFilter, string> = {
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

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<HeroFilterState>(EMPTY_FILTERS);

  const activeFilterCount =
    (filters.kind ? 1 : 0) +
    (filters.bedrooms !== undefined ? 1 : 0) +
    filters.propertyTypes.length +
    (filters.minPriceInput || filters.maxPriceInput ? 1 : 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const params = new URLSearchParams();
    const trimmed = query.trim();
    if (trimmed) params.set('q', trimmed);

    if (filters.kind) params.set('kind', filters.kind);
    if (filters.bedrooms !== undefined)
      params.set('bedrooms', String(filters.bedrooms));

    if (filters.propertyTypes.length > 0) {
      const mapped = Array.from(
        new Set(filters.propertyTypes.map((t) => TYPE_TO_BACKEND[t])),
      );
      params.set('propertyType', mapped.join(','));
    }

    const minKobo = parsePriceToKobo(filters.minPriceInput);
    const maxKobo = parsePriceToKobo(filters.maxPriceInput);
    if (minKobo !== null) params.set('minPriceKobo', String(minKobo));
    if (maxKobo !== null) params.set('maxPriceKobo', String(maxKobo));

    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : '/listings');
  }

  return (
    <section className="relative min-h-[92vh] w-full overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,var(--color-primary-dark)_0%,var(--color-primary-darkish)_60%,var(--color-primary)_100%)]">
        <Image
          src="/images/arya-hero.webp"
          alt=""
          fill
          priority
          className="object-cover opacity-90"
        />
        {/* Flat dark scrim for legibility */}
        <div className="absolute inset-0 bg-black/50" />
        {/* Bottom fade into next section */}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[var(--color-background)]" />
      </div>

      {/* Foreground */}
      <div className="relative z-10 mx-auto flex min-h-[92vh] w-full max-w-6xl flex-col justify-center px-4 pt-28 pb-40">
        <div className="grid items-center gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Know the property
              <br />
              before you commit to it.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
              Verified listings, real power/water/flood data, and resident
              observations. Housing intelligence, available for you.
            </p>
          </div>

          <div className="relative hidden lg:block">
  <div className="relative h-[420px] w-[360px]">
    {/* Back card */}
    <div className="absolute inset-0 translate-x-8 translate-y-8">
      <HeroListingCard variant="back" />
    </div>
    {/* Front card */}
    <div className="absolute inset-0">
      <HeroListingCard variant="front" />
    </div>
  </div>
</div>
        </div>

        <div className="mt-10 flex justify-center lg:hidden">
          <HeroListingCard />
        </div>
      </div>

      {/* Search + filters — anchored at bottom, panel grows upward */}
      <div className="absolute inset-x-0 bottom-12 z-20 flex flex-col items-center px-4 sm:bottom-16">
        <div className="flex w-full max-w-2xl flex-col items-center">
          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                key="filters"
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: 'auto', marginBottom: 12 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-full overflow-hidden"
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="absolute -top-2 right-4 z-10 flex h-7 items-center gap-1 rounded-full border border-outline-color bg-white px-2.5 text-xs font-semibold text-secondary-text shadow-sm transition-colors hover:text-primary-text"
                  >
                    <X className="h-3 w-3" />
                    Clear
                  </button>
                  <HeroFilters state={filters} onChange={setFilters} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="w-full">
            <div className="flex items-center gap-2 rounded-full border border-white/50 bg-white/70 p-1.5 shadow-2xl shadow-black/10 backdrop-blur-2xl">
              <Search className="ml-3 h-5 w-5 shrink-0 text-secondary-text" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by area, rooms, or listing type"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm text-primary-text outline-none placeholder:text-secondary-text sm:text-base"
              />

              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className="relative flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-secondary-text transition-colors hover:bg-white/40 hover:text-primary-text"
                aria-label="Toggle filters"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                type="submit"
                aria-label="Search"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}