'use client';

import { AlertCircle, BedDouble } from 'lucide-react';

import { parsePriceToKobo } from '@/lib/price';

export type ListingKind = 'RENT' | 'SALE';

export type PropertyTypeFilter =
  | 'APARTMENT'
  | 'HOUSE'
  | 'DUPLEX'
  | 'SEMI_DETACHED'
  | 'DETACHED'
  | 'BUNGALOW'
  | 'TERRACE'
  | 'FLAT'
  | 'SHOP'
  | 'OFFICE'
  | 'WAREHOUSE'
  | 'LAND';

export type HeroFilterState = {
  kind: ListingKind;
  bedrooms?: number;
  propertyTypes: PropertyTypeFilter[];
  minPriceInput: string;
  maxPriceInput: string;
};

type Props = {
  state: HeroFilterState;
  onChange: (next: HeroFilterState) => void;
};

const PROPERTY_TYPE_OPTIONS: {
  value: PropertyTypeFilter;
  label: string;
}[] = [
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

const BEDROOM_OPTIONS = [
  { value: undefined, label: 'Any' },
  { value: 1, label: '1+' },
  { value: 2, label: '2+' },
  { value: 3, label: '3+' },
  { value: 4, label: '4+' },
  { value: 5, label: '5+' },
] as const;

export function HeroFilters({ state, onChange }: Props) {
  function toggleType(type: PropertyTypeFilter) {
    const next = state.propertyTypes.includes(type)
      ? state.propertyTypes.filter((t) => t !== type)
      : [...state.propertyTypes, type];
    onChange({ ...state, propertyTypes: next });
  }

  // Inline price validation: shows an error message under the price inputs
  // when a value is typed but can't be parsed, or when min > max.
  const priceError = (() => {
    const minRaw = state.minPriceInput.trim();
    const maxRaw = state.maxPriceInput.trim();

    const min = minRaw ? parsePriceToKobo(minRaw) : null;
    const max = maxRaw ? parsePriceToKobo(maxRaw) : null;

    if (minRaw && min === null) {
      return `Couldn't read "${minRaw}" — try 500k or 5m`;
    }
    if (maxRaw && max === null) {
      return `Couldn't read "${maxRaw}" — try 500k or 5m`;
    }
    if (min !== null && max !== null && min > max) {
      return 'Min price is higher than max price';
    }
    return null;
  })();

  return (
    <div className="mt-3 w-full max-w-2xl rounded-3xl border border-white/50 bg-white/60 p-5 shadow-2xl shadow-black/20 backdrop-blur-2xl">
      {/* Kind toggle */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Listing type
        </p>
        <div className="inline-flex rounded-full bg-white/50 p-1">
          {(['RENT', 'SALE'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onChange({ ...state, kind: k })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                state.kind === k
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
      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Bedrooms
        </p>
        <div className="flex flex-wrap gap-2">
          {BEDROOM_OPTIONS.map((opt) => {
            const active = state.bedrooms === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChange({ ...state, bedrooms: opt.value })}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-primary-text/15 bg-white text-primary-text hover:border-primary/40'
                }`}
              >
                {opt.value !== undefined && <BedDouble size={14} />}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Property types */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Property type
        </p>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPE_OPTIONS.map((opt) => {
            const active = state.propertyTypes.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleType(opt.value)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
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

      {/* Price range */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary-text">
          Price range
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <PriceInput
            label="Min"
            showLabelOnMobile
            invalid={!!priceError && state.minPriceInput.trim().length > 0 && parsePriceToKobo(state.minPriceInput.trim()) === null}
            value={state.minPriceInput}
            onChange={(v) => onChange({ ...state, minPriceInput: v })}
            placeholder="e.g. 500k"
          />
          <span className="hidden text-secondary-text sm:inline">–</span>
          <PriceInput
            label="Max"
            showLabelOnMobile
            invalid={!!priceError && state.maxPriceInput.trim().length > 0 && parsePriceToKobo(state.maxPriceInput.trim()) === null}
            value={state.maxPriceInput}
            onChange={(v) => onChange({ ...state, maxPriceInput: v })}
            placeholder="e.g. 5m"
          />
        </div>

        {priceError ? (
          <p className="mt-2 flex items-center gap-1 text-xs text-red-500">
            <AlertCircle size={12} />
            {priceError}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-secondary-text">
            Use <span className="font-mono">k</span> or{' '}
            <span className="font-mono">m</span> for shorthand (e.g. 500k, 2.5m)
          </p>
        )}
      </div>
    </div>
  );
}

function PriceInput({
  label,
  value,
  onChange,
  placeholder,
  showLabelOnMobile,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  showLabelOnMobile?: boolean;
  invalid?: boolean;
}) {
  return (
    <label className="w-full sm:flex-1">
      <span className="sr-only">{label}</span>
      <div
        className={`flex items-center gap-2 rounded-full border bg-white px-3 py-2 transition-colors ${
          invalid
            ? 'border-red-400 focus-within:border-red-500'
            : 'border-primary-text/15 focus-within:border-primary'
        }`}
      >
        {showLabelOnMobile && (
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary-text sm:hidden">
            {label}
          </span>
        )}
        <span className="text-sm text-secondary-text">₦</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm text-primary-text outline-none placeholder:text-secondary-text"
        />
      </div>
    </label>
  );
}