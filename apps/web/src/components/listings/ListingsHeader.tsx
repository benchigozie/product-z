'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, MapPin, ChevronDown, Check } from 'lucide-react';

const STATES = [
  { value: 'NG-LA', label: 'Lagos' },
  { value: 'NG-FC', label: 'Abuja (FCT)' },
  { value: 'NG-RI', label: 'Rivers' },
  { value: 'NG-KN', label: 'Kano' },
  { value: 'NG-OY', label: 'Oyo' },
  { value: 'NG-EN', label: 'Enugu' },
  { value: 'NG-KD', label: 'Kaduna' },
];

const PREFERRED_STATE_KEY = 'pz_preferred_state';

export function ListingsHeader() {
  const router = useRouter();
  const sp = useSearchParams();

  const [query, setQuery] = useState(sp.get('q') ?? '');
  const [locationOpen, setLocationOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const stateId = sp.get('stateId') ?? '';

  useEffect(() => {
    setQuery(sp.get('q') ?? '');
  }, [sp]);

  // Persist the preferred state in localStorage for future visits
  useEffect(() => {
    if (stateId) {
      localStorage.setItem(PREFERRED_STATE_KEY, stateId);
    }
  }, [stateId]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        locationOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setLocationOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [locationOpen]);

  function updateParams(updates: Record<string, string | undefined>) {
    const next = new URLSearchParams(sp.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === '') next.delete(key);
      else next.set(key, value);
    }
    next.delete('cursor');
    window.location.href = `/listings?${next.toString()}`;
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: query.trim() || undefined });
  }

  function selectState(value: string) {
    updateParams({ stateId: value || undefined });
    setLocationOpen(false);
  }

  const activeStateLabel =
    STATES.find((s) => s.value === stateId)?.label ?? 'All Nigeria';

  const headingText = sp.get('q')
    ? `Results for "${sp.get('q')}"`
    : activeStateLabel !== 'All Nigeria'
      ? `Listings in ${activeStateLabel}`
      : 'Listings across Nigeria';

  return (
    <div className="mb-8 space-y-4">
      {/* Heading */}
      <div>
        <p className="text-sm font-medium text-primary">Browse listings</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
          {headingText}
        </h1>
      </div>

      {/* Search + Location */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={handleSearch} className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by area, property name..."
            className="h-12 w-full rounded-full border border-outline-color bg-white pl-12 pr-4 text-sm text-primary-text outline-none transition-colors focus:border-primary"
          />
        </form>

        {/* Location dropdown */}
        <div className="relative sm:w-56" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setLocationOpen((v) => !v)}
            className="flex h-12 w-full items-center justify-between gap-2 rounded-full border border-outline-color bg-white px-4 text-sm font-medium text-primary-text transition-colors hover:border-primary"
          >
            <span className="flex items-center gap-2 truncate">
              <MapPin className="h-4 w-4 shrink-0 text-secondary-text" />
              <span className="truncate">{activeStateLabel}</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-secondary-text transition-transform ${
                locationOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {locationOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-full min-w-[220px] overflow-hidden rounded-2xl border border-outline-color bg-white p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => selectState('')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-background ${
                  !stateId
                    ? 'bg-primary-soft font-semibold text-primary'
                    : 'text-primary-text'
                }`}
              >
                All Nigeria
                {!stateId && <Check className="h-4 w-4" />}
              </button>
              <div className="my-1 h-px bg-outline-color" />
              {STATES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => selectState(s.value)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-background ${
                    stateId === s.value
                      ? 'bg-primary-soft font-semibold text-primary'
                      : 'text-primary-text'
                  }`}
                >
                  {s.label}
                  {stateId === s.value && <Check className="h-4 w-4" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}