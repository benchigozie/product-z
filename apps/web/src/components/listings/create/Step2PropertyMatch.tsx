'use client';

import { useEffect, useState } from 'react';
import { Search, MapPin, Loader2, Home, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { UserPropertyRole } from '@/types/listing';

type SearchResult = {
  id: string;
  title: string;
  displayLocation: string;
  isProvisional: boolean;
};

export function Step2PropertyMatch({
  initialData,
  onSubmit,
  onBack,
}: {
  initialData: any;
  onSubmit: (propertyId: string, role: UserPropertyRole | null) => void;
  onBack: () => void;
}) {
  const [query, setQuery] = useState(initialData.address || '');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Auto-search on mount if they DIDN'T check "existing property"
  useEffect(() => {
    if (!initialData.isExistingProperty && initialData.address) {
      runSearch(initialData.address);
    }
  }, [initialData.isExistingProperty, initialData.address]);

  async function runSearch(q: string) {
    if (!q.trim()) return;
    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await apiFetch<SearchResult[]>(
        `/listings/properties/search?stateId=${initialData.stateId}&q=${encodeURIComponent(q)}`
      );
      setResults(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSelect(id: string) {
    setSelectedId(id);
    try {
      const role = await apiFetch<UserPropertyRole>(`/properties/${id}/me`);
      onSubmit(id, role);
    } catch {
      onSubmit(id, null);
    }
  }

  async function handleCreateNew() {
    // If they chose to create new, we pass a special flag to the wizard
    // The backend will create a provisional property based on Step 1 data
    onSubmit('NEW', null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-primary-text">
          {initialData.isExistingProperty ? 'Find the existing property' : 'Is this the same property?'}
        </h2>
        <p className="mt-1 text-sm text-secondary-text">
          {initialData.isExistingProperty
            ? 'Search for the property you want to attach this listing to.'
            : 'We searched our database based on the address you provided. Let us know if we found it.'}
        </p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); runSearch(query); }} className="relative">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary-text" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by address or name..."
          className="h-12 w-full rounded-xl border border-outline-color bg-white pl-12 pr-4 text-sm outline-none focus:border-primary"
        />
      </form>

      {isSearching && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      {!isSearching && hasSearched && (
        <div className="space-y-3">
          {results.length === 0 ? (
            <div className="rounded-xl border border-outline-color bg-background p-6 text-center">
              <p className="text-sm font-semibold text-primary-text">No matching properties found</p>
              <p className="mt-1 text-sm text-secondary-text">This looks like a new property. We'll create it for you.</p>
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                onClick={() => handleSelect(r.id)}
                disabled={!!selectedId}
                className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-colors ${
                  selectedId === r.id
                    ? 'border-primary bg-primary-soft'
                    : 'border-outline-color bg-white hover:border-primary'
                }`}
              >
                <div>
                  <p className="font-semibold text-primary-text">{r.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-sm text-secondary-text">
                    <MapPin className="h-3.5 w-3.5" />
                    {r.displayLocation}
                  </p>
                </div>
                {selectedId === r.id ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : (
                  <span className="text-sm font-semibold text-primary">Select →</span>
                )}
              </button>
            ))
          )}
        </div>
      )}

      <div className="border-t border-outline-color pt-6 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <button
          type="button"
          onClick={onBack}
          className="rounded-full px-6 py-2.5 text-sm font-semibold text-secondary-text hover:text-primary-text"
        >
          Back
        </button>
        
        <button
          type="button"
          onClick={handleCreateNew}
          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          {results.length > 0 ? 'None of these, create new' : 'Continue as new property'}
        </button>
      </div>
    </div>
  );
}