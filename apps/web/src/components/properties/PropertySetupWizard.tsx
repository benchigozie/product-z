'use client';

import { useState, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Building2, Home, Warehouse, Plus, X } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { useModal } from '@/components/ui/ModalProvider';
import type { CreatePropertyDto, UnitSpec } from '@/types/property';

const NATURE_OPTIONS = [
  {
    value: 'STANDALONE' as const,
    icon: Home,
    label: 'A standalone property',
    description: 'A house, apartment, shop, office that you own or manage.',
  },
  {
    value: 'BUILDING' as const,
    icon: Building2,
    label: 'A building with units',
    description: 'A structure containing multiple apartments, shops, or offices. You\'ll specify how many.',
  },
  {
    value: 'COMPOUND' as const,
    icon: Warehouse,
    label: 'A compound with buildings',
    description: 'A complex containing multiple buildings. You\'ll add each building\'s units separately.',
  },
];

const STANDALONE_TYPES = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'HOUSE', label: 'House' },
  { value: 'SHOP', label: 'Shop' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'LAND', label: 'Land' },
];

const BUILDING_UNIT_TYPES = [
  { value: 'APARTMENT', label: 'Apartments', defaultPrefix: 'Apt' },
  { value: 'SHOP', label: 'Shops', defaultPrefix: 'Shop' },
  { value: 'OFFICE', label: 'Offices', defaultPrefix: 'Office' },
];

const NIGERIA_ID = 't9rtubd7sr6jqa2nwe7ceffk';
const LAGOS_ID = 'e2rfoik4ho6hm3esesjf8f05';

type WizardData = {
  nature: string;
  name: string;
  address: string;
  street: string;
  houseNumber: string;
  landmark: string;
  unitIdentifier: string;
  standaloneType: string;
  unitSpecs: UnitSpec[];
};

type Props = {
  existingPropertyId?: string;
  initialData?: Partial<WizardData>;
};

export function PropertySetupWizard({ existingPropertyId, initialData }: Props) {
  const router = useRouter();
  const { showAlert } = useModal();
  const isResume = !!existingPropertyId;

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [data, setData] = useState<WizardData>({
    nature: initialData?.nature ?? '',
    name: initialData?.name ?? '',
    address: initialData?.address ?? '',
    street: initialData?.street ?? '',
    houseNumber: initialData?.houseNumber ?? '',
    landmark: initialData?.landmark ?? '',
    unitIdentifier: initialData?.unitIdentifier ?? '',
    standaloneType: initialData?.standaloneType ?? '',
    unitSpecs:
      initialData?.unitSpecs ??
      (initialData?.nature === 'COMPOUND'
        ? [{ type: 'BUILDING', count: 0, prefix: 'Building', startNumber: 1 }]
        : []),
  });

  const set = (updates: Partial<WizardData>) => setData((d) => ({ ...d, ...updates }));

  const hasChildSupport = data.nature === 'BUILDING' || data.nature === 'COMPOUND';

  const step1Valid =
    data.nature !== '' && (data.nature !== 'STANDALONE' || data.standaloneType !== '');
  const step2Valid = data.address.trim().length > 0;
  const step3Valid =
    !hasChildSupport ||
    (data.unitSpecs.length > 0 &&
      data.unitSpecs.every((s) => s.count > 0 && s.type !== '' && s.prefix !== ''));

  const canSaveDraft = step >= 2 && step2Valid;
  const canFinish = step2Valid && step3Valid;

  function resolvePropertyType(): string {
    if (data.nature === 'STANDALONE') return data.standaloneType;
    return data.nature;
  }

  function addUnitSpec() {
    if (data.nature === 'COMPOUND') {
      if (data.unitSpecs.length > 0) return;
      set({
        unitSpecs: [{ type: 'BUILDING', count: 0, prefix: 'Building', startNumber: 1 }],
      });
      return;
    }

    set({
      unitSpecs: [
        ...data.unitSpecs,
        { type: '', count: 0, prefix: '', startNumber: 1 },
      ],
    });
  }

  function updateUnitSpec(index: number, updates: Partial<UnitSpec>) {
    const next = [...data.unitSpecs];
    const spec = { ...next[index], ...updates };

    // Type change ALWAYS resets the prefix to the type's default.
    if (updates.type) {
      const typeDef = BUILDING_UNIT_TYPES.find((t) => t.value === updates.type);
      if (typeDef) spec.prefix = typeDef.defaultPrefix;
    }

    next[index] = spec;
    set({ unitSpecs: next });
  }

  function removeUnitSpec(index: number) {
    set({ unitSpecs: data.unitSpecs.filter((_, i) => i !== index) });
  }

  function buildPayload(completeSetup: boolean): CreatePropertyDto {
    const payload: CreatePropertyDto = {
      propertyType: resolvePropertyType(),
      countryId: NIGERIA_ID,
      stateId: LAGOS_ID,
      name: data.name || undefined,
      address: data.address,
      street: data.street || undefined,
      houseNumber: data.houseNumber || undefined,
      landmark: data.landmark || undefined,
      unitIdentifier: data.unitIdentifier || undefined,
      completeSetup,
    };

    if (hasChildSupport && data.unitSpecs.length > 0) {
      payload.units = data.unitSpecs
        .filter((s) => s.count > 0 && s.type !== '')
        .map((s) => ({
          type: s.type,
          count: s.count,
          prefix: s.prefix || 'Unit',
          startNumber: s.startNumber ?? 1,
        }));
    }

    return payload;
  }

  async function handleSaveDraft() {
    if (!canSaveDraft) return;
    setIsSubmitting(true);
    try {
      const payload = buildPayload(false);
      if (isResume) {
        await apiFetch(`/properties/${existingPropertyId}/setup`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/properties', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      router.push('/dashboard/properties');
    } catch (err) {
      await showAlert({
        title: 'Could not save',
        description: err instanceof Error ? err.message : 'Something went wrong.',
      });
      setIsSubmitting(false);
    }
  }

  async function handleFinish() {
    if (!canFinish) return;
    setIsSubmitting(true);
    try {
      const payload = buildPayload(true);
      let result: any;
      if (isResume) {
        result = await apiFetch(`/properties/${existingPropertyId}/setup`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        result = await apiFetch('/properties', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      const propertyId = isResume ? existingPropertyId : result?.id;

      if (data.nature === 'COMPOUND' && propertyId) {
        router.push(`/dashboard/properties/${propertyId}`);
      } else {
        router.push('/dashboard/properties');
      }
    } catch (err) {
      await showAlert({
        title: 'Could not create property',
        description: err instanceof Error ? err.message : 'Something went wrong.',
      });
      setIsSubmitting(false);
    }
  }

  const steps = [
    { num: 1, label: 'Type' },
    { num: 2, label: 'Address' },
    ...(hasChildSupport ? [{ num: 3, label: data.nature === 'COMPOUND' ? 'Buildings' : 'Units' }] : []),
  ];

  const totalUnits = data.unitSpecs.reduce((sum, s) => sum + (s.count || 0), 0);

  return (
    <div className="mx-auto max-w-3xl py-12 px-4">
      {/* Stepper */}
      <div className="mb-10 flex items-center">
        {steps.map((s, i) => (
          <Fragment key={s.num}>
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  step >= s.num ? 'bg-primary text-white' : 'bg-background text-secondary-text'
                }`}
              >
                {step > s.num ? <Check className="h-5 w-5" /> : s.num}
              </div>
              <span
                className={`mt-2 text-xs font-medium ${
                  step >= s.num ? 'text-primary-text' : 'text-secondary-text'
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`mx-4 h-0.5 flex-1 ${step > s.num ? 'bg-primary' : 'bg-background'}`}
              />
            )}
          </Fragment>
        ))}
      </div>

      <div className="rounded-3xl border border-outline-color bg-white p-6 sm:p-8">
        {/* STEP 1: NATURE */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                What are you adding?
              </h2>
              <p className="mt-1 text-sm text-secondary-text">
                Pick the type that best describes this property.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {NATURE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = data.nature === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => set({ nature: opt.value, standaloneType: '', unitSpecs: [] })}
                    className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary-soft'
                        : 'border-outline-color bg-white hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          selected ? 'bg-primary text-white' : 'bg-primary-soft text-primary'
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-primary-text">{opt.label}</p>
                        <p className="mt-1 text-xs leading-5 text-secondary-text">
                          {opt.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {data.nature === 'STANDALONE' && (
              <div className="rounded-2xl border border-outline-color bg-background p-4">
                <p className="mb-3 text-sm font-medium text-primary-text">What type?</p>
                <div className="flex flex-wrap gap-2">
                  {STANDALONE_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => set({ standaloneType: t.value })}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        data.standaloneType === t.value
                          ? 'border-primary bg-primary text-white'
                          : 'border-outline-color bg-white text-primary-text hover:border-primary/40'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => {
                  if (data.nature === 'COMPOUND' && data.unitSpecs.length === 0) {
                    set({
                      unitSpecs: [{ type: 'BUILDING', count: 0, prefix: 'Building', startNumber: 1 }],
                    });
                  }
                  setStep(2);
                }}
                disabled={!step1Valid}
                className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-300 cursor-pointer hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: ADDRESS */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-primary-text">Where is it?</h2>
              <p className="mt-1 text-sm text-secondary-text">
                Give us enough to identify and locate the property.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Property name (optional)</label>
                <input
                  type="text"
                  value={data.name}
                  onChange={(e) => set({ name: e.target.value })}
                  placeholder="e.g. Adeola Court"
                  className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Street address</label>
                <input
                  type="text"
                  required
                  value={data.address}
                  onChange={(e) => set({ address: e.target.value })}
                  placeholder="e.g. 12 Adeola Street"
                  className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Area / City</label>
                  <input
                    type="text"
                    value={data.landmark}
                    onChange={(e) => set({ landmark: e.target.value })}
                    placeholder="e.g. Ikeja GRA, Lagos"
                    className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">House number (optional)</label>
                  <input
                    type="text"
                    value={data.houseNumber}
                    onChange={(e) => set({ houseNumber: e.target.value })}
                    placeholder="e.g. 12"
                    className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-full px-6 py-2.5 text-sm font-semibold text-secondary-text transition-colors duration-300 hover:text-primary-text cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={!canSaveDraft || isSubmitting}
                className="rounded-full border border-outline-color px-6 py-2.5 text-sm font-semibold text-primary-text transition-colors duration-300 cursor-pointer hover:bg-background disabled:opacity-50"
              >
                Save and finish later
              </button>
              {hasChildSupport ? (
                <button
                  type="button"
                  onClick={() => {
                    if (data.nature === 'BUILDING' && data.unitSpecs.length === 0) {
                      set({
                        unitSpecs: [{ type: 'APARTMENT', count: 0, prefix: 'Apt', startNumber: 1 }],
                      });
                    }
                    setStep(3);
                  }}
                  disabled={!step2Valid}
                  className="ml-auto rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-300 cursor-pointer hover:bg-primary-dark disabled:opacity-50"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={!canFinish || isSubmitting}
                  className="ml-auto rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-300 cursor-pointer hover:bg-primary-dark disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Finish setup'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: UNITS */}
        {step === 3 && hasChildSupport && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                {data.nature === 'COMPOUND' ? 'How many buildings?' : 'What units are in this building?'}
              </h2>
              <p className="mt-1 text-sm text-secondary-text">
                {data.nature === 'COMPOUND'
                  ? 'We\'ll create the buildings. You\'ll add each building\'s units on the next page.'
                  : 'Add each type of unit. A building can have apartments and shops, for example.'}
              </p>
            </div>

            <div className="space-y-3">
              {data.unitSpecs.map((spec, idx) => {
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
                      {data.nature === 'BUILDING' && (
                        <div>
                          <label className="mb-1 block text-xs font-medium text-secondary-text">
                            Unit type
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {BUILDING_UNIT_TYPES.map((t) => (
                              <button
                                key={t.value}
                                type="button"
                                onClick={() => updateUnitSpec(idx, { type: t.value })}
                                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer duration-300 ${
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
                      )}

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-secondary-text">
                            {data.nature === 'COMPOUND' ? 'Count' : 'How many'}
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={spec.count || ''}
                            onChange={(e) => updateUnitSpec(idx, { count: Number(e.target.value) })}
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
                            onChange={(e) => updateUnitSpec(idx, { prefix: e.target.value })}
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
                            onChange={(e) => updateUnitSpec(idx, { startNumber: Number(e.target.value) })}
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

                    {data.nature === 'BUILDING' && data.unitSpecs.length > 1 && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeUnitSpec(idx)}
                          className="inline-flex items-center gap-1 text-xs cursor-pointer font-medium text-red-700 hover:text-red-700"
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

            {data.nature === 'BUILDING' && (
              <button
                type="button"
                onClick={addUnitSpec}
                className="inline-flex items-center gap-2 rounded-full border border-outline-color px-4 py-2 text-sm font-semibold text-primary-text hover:border-primary hover:text-primary transition-colors duration-300 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add another unit type
              </button>
            )}

            {totalUnits > 0 && (
              <p className="text-sm text-secondary-text">
                Total: <span className="font-semibold text-primary-text">{totalUnits}</span>{' '}
                {data.nature === 'COMPOUND' ? 'buildings' : 'units'} across{' '}
                {data.unitSpecs.filter((s) => s.count > 0).length} type
                {data.unitSpecs.filter((s) => s.count > 0).length === 1 ? '' : 's'}
              </p>
            )}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-full px-6 py-2.5 text-sm font-semibold text-secondary-text hover:text-primary-text cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                className="rounded-full border border-outline-color px-6 py-2.5 text-sm font-semibold text-primary-text transition-colors hover:bg-background disabled:opacity-50 duration-300 cursor-pointer"
              >
                Save and finish later
              </button>
              <button
                type="button"
                onClick={handleFinish}
                disabled={!canFinish || isSubmitting}
                className="ml-auto rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-50 duration-300 cursor-pointer"
              >
                {isSubmitting ? 'Saving...' : 'Finish setup'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}