'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, ChevronLeft, Loader2, Plus, X } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { useModal } from '@/components/ui/ModalProvider';
import type {
  OwnedProperty,
  PropertyBuildingChild,
  UnitSpec,
} from '@/types/property';

const BUILDING_UNIT_TYPES = [
  { value: 'APARTMENT', label: 'Apartments', defaultPrefix: 'Apt' },
  { value: 'SHOP', label: 'Shops', defaultPrefix: 'Shop' },
  { value: 'OFFICE', label: 'Offices', defaultPrefix: 'Office' },
];

const NIGERIA_ID = 't9rtubd7sr6jqa2nwe7ceffk';
const LAGOS_ID = 'e2rfoik4ho6hm3esesjf8f05';

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { showAlert } = useModal();
  const propertyId = params.id as string;

  const [property, setProperty] = useState<OwnedProperty | null>(null);
  const [buildings, setBuildings] = useState<PropertyBuildingChild[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [addUnitsFor, setAddUnitsFor] = useState<PropertyBuildingChild | null>(null);
  const [unitSpecs, setUnitSpecs] = useState<UnitSpec[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function load() {
    try {
      const all = await apiFetch<OwnedProperty[]>('/properties/mine');
      const found = all.find((p) => p.id === propertyId);
      if (!found) {
        await showAlert({ title: 'Property not found' });
        router.push('/dashboard/properties');
        return;
      }
      setProperty(found);

      if (found.propertyType === 'COMPOUND') {
        const children = await apiFetch<PropertyBuildingChild[]>(
          `/properties/${propertyId}/children`,
        );
        setBuildings(children);
      }
    } catch (err) {
      await showAlert({
        title: 'Could not load property',
        description: err instanceof Error ? err.message : 'Something went wrong.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [propertyId]);

  function openAddUnits(building: PropertyBuildingChild) {
    setAddUnitsFor(building);
    setUnitSpecs([{ type: 'APARTMENT', count: 0, prefix: 'Apt', startNumber: 1 }]);
  }

  function closeAddUnits() {
    setAddUnitsFor(null);
    setUnitSpecs([]);
  }

  function addSpec() {
    setUnitSpecs((prev) => [
      ...prev,
      { type: '', count: 0, prefix: '', startNumber: 1 },
    ]);
  }

  function updateSpec(index: number, updates: Partial<UnitSpec>) {
    setUnitSpecs((prev) => {
      const next = [...prev];
      const spec = { ...next[index], ...updates };
      if (updates.type) {
        const typeDef = BUILDING_UNIT_TYPES.find((t) => t.value === updates.type);
        if (typeDef) spec.prefix = typeDef.defaultPrefix;
      }
      next[index] = spec;
      return next;
    });
  }

  function removeSpec(index: number) {
    setUnitSpecs((prev) => prev.filter((_, i) => i !== index));
  }

  async function submitAddUnits() {
    if (!addUnitsFor) return;
    const validSpecs = unitSpecs.filter(
      (s) => s.count > 0 && s.type !== '' && s.prefix !== '',
    );
    if (validSpecs.length === 0) {
      await showAlert({
        title: 'Nothing to add',
        description: 'Add at least one unit spec with a type and count.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch(`/properties/${addUnitsFor.id}/setup`, {
        method: 'POST',
        body: JSON.stringify({
          propertyType: 'BUILDING',
          countryId: NIGERIA_ID,
          stateId: LAGOS_ID,
          address: property?.address,
          landmark: property?.landmark,
          units: validSpecs.map((s) => ({
            type: s.type,
            count: s.count,
            prefix: s.prefix,
            startNumber: s.startNumber ?? 1,
          })),
          completeSetup: true,
        }),
      });
      closeAddUnits();
      await load();
    } catch (err) {
      await showAlert({
        title: 'Could not add units',
        description: err instanceof Error ? err.message : 'Something went wrong.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!property) return null;

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        href="/dashboard/properties"
        className="inline-flex items-center gap-1 text-sm text-secondary-text hover:text-primary"
      >
        <ChevronLeft size={16} />
        Back to properties
      </Link>

      <div>
        <p className="text-sm text-primary">{property.propertyType}</p>
        <h1 className="mt-1 text-2xl font-semibold text-primary-text">
          {property.name ?? 'Untitled property'}
        </h1>
        <p className="mt-1 text-sm text-secondary-text">
          {property.address}
          {property.landmark && ` · ${property.landmark}`}
        </p>
      </div>

      {property.propertyType === 'COMPOUND' ? (
        <div className="overflow-hidden rounded-2xl border border-outline-color bg-white">
          <div className="border-b border-outline-color px-5 py-4">
            <h2 className="text-sm font-semibold text-primary-text">
              Buildings in this compound
            </h2>
            <p className="mt-1 text-xs text-secondary-text">
              Add units to each building to complete the setup.
            </p>
          </div>

          {buildings.length === 0 ? (
            <div className="p-8 text-center text-sm text-secondary-text">
              No buildings yet.
            </div>
          ) : (
            <div className="divide-y divide-outline-color">
              {buildings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <Building2 size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-primary-text">
                        {b.name ?? 'Building'}
                      </p>
                      <p className="mt-0.5 text-xs text-secondary-text">
                        {b.childCount} unit{b.childCount === 1 ? '' : 's'}
                        {!b.isSetupComplete && ' · Not set up'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddUnits(b)}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition-colors duration-300 cursor-pointer"
                  >
                    <Plus size={15} />
                    {b.childCount === 0 ? 'Add units' : 'Add more units'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-outline-color bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-secondary-text">Units</p>
              <p className="mt-1 text-xl font-bold text-primary-text">{property.unitCount}</p>
            </div>
            <div>
              <p className="text-xs text-secondary-text">Occupied</p>
              <p className="mt-1 text-xl font-bold text-primary-text">{property.occupiedCount}</p>
            </div>
            <div>
              <p className="text-xs text-secondary-text">Available</p>
              <p className="mt-1 text-xl font-bold text-primary-text">{property.availableCount}</p>
            </div>
          </div>
        </div>
      )}

      {addUnitsFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={closeAddUnits}
              disabled={isSubmitting}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-secondary-text hover:bg-background hover:text-primary-text disabled:opacity-50 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="pr-10 text-lg font-semibold text-primary-text">
              Add units to {addUnitsFor.name ?? 'building'}
            </h2>
            <p className="mt-1 text-sm text-secondary-text">
              A building can have multiple unit types. Add each one.
            </p>

            <div className="mt-5 space-y-3">
              {unitSpecs.map((spec, idx) => {
                const prefix = spec.prefix || 'Unit';
                const start = spec.startNumber ?? 1;
                const names =
                  spec.count > 0
                    ? Array.from({ length: Math.min(spec.count, 4) }, (_, i) => `${prefix} ${start + i}`).join(', ') +
                      (spec.count > 4 ? `, … ${prefix} ${start + spec.count - 1}` : '')
                    : null;

                return (
                  <div key={idx} className="rounded-2xl border border-outline-color bg-background p-4">
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-secondary-text">
                          Unit type
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {BUILDING_UNIT_TYPES.map((t) => (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => updateSpec(idx, { type: t.value })}
                              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors duration-300 cursor-pointer ${
                                spec.type === t.value
                                  ? 'border-primary bg-primary text-white'
                                  : 'border-outline-color bg-white text-primary-text hover:border-primary/40'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-secondary-text">
                            How many
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={spec.count || ''}
                            onChange={(e) => updateSpec(idx, { count: Number(e.target.value) })}
                            placeholder="e.g. 4"
                            className="w-full rounded-lg border border-outline-color bg-white p-2 text-sm outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-secondary-text">
                            Name prefix
                          </label>
                          <input
                            type="text"
                            value={spec.prefix}
                            onChange={(e) => updateSpec(idx, { prefix: e.target.value })}
                            placeholder="e.g. Apt"
                            className="w-full rounded-lg border border-outline-color bg-white p-2 text-sm outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-secondary-text">
                            Starts at
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={spec.startNumber ?? 1}
                            onChange={(e) => updateSpec(idx, { startNumber: Number(e.target.value) })}
                            className="w-full rounded-lg border border-outline-color bg-white p-2 text-sm outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      {names && (
                        <p className="text-xs text-secondary-text">
                          Will create: <span className="font-medium text-primary-text">{names}</span>
                        </p>
                      )}
                    </div>

                    {unitSpecs.length > 1 && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeSpec(idx)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addSpec}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-outline-color px-4 py-2 text-sm font-semibold text-primary-text hover:border-primary hover:text-primary transition-colors duration-300 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add another unit type
            </button>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeAddUnits}
                disabled={isSubmitting}
                className="rounded-full border border-outline-color px-5 py-2 text-sm font-semibold text-primary-text hover:bg-background disabled:opacity-50 transition-colors duration-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitAddUnits}
                disabled={isSubmitting}
                className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50 transition-colors duration-300 cursor-pointer"
              >
                {isSubmitting ? 'Adding...' : 'Add units'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}