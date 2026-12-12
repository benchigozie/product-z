'use client';

import { useState, useEffect, Fragment } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check } from 'lucide-react';

import { Step1Details } from '@/components/listings/create/Step1Details';
import { Step2PropertyMatch } from '@/components/listings/create/Step2PropertyMatch';
import { Step3Photos } from '@/components/listings/create/Step3Photos';
import type { UserPropertyRole } from '@/types/listing';

import { useWorkspace } from '@/context/WorkspaceContext';
import { useModal } from '@/components/ui/ModalProvider';

const RELATIONSHIP_BY_WORKSPACE = {
  agent: 'AGENT',
  landlord: 'LANDLORD',
  personal: 'TENANT',
} as const;

export default function NewListingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeId = searchParams.get('id');

  const { workspace } = useWorkspace();
  const { showAlert } = useModal();
  const relationshipType = RELATIONSHIP_BY_WORKSPACE[workspace];

  const [step, setStep] = useState(resumeId ? 3 : 1);
  const [isLoadingDraft, setIsLoadingDraft] = useState(!!resumeId);

  const [wizardData, setWizardData] = useState({
    title: '',
    description: '',
    kind: 'RENT' as 'RENT' | 'SALE',
    displayLocation: '',
    stateId: 'e2rfoik4ho6hm3esesjf8f05',
    address: '',
    propertyType: 'APARTMENT',
    unitIdentifier: '',
    bedrooms: 1,
    bathrooms: 1,
    priceNaira: '',
    period: 'YEARLY' as 'MONTHLY' | 'YEARLY' | 'TOTAL',
    isExistingProperty: false,
    propertyId: '',
    propertyRole: null as UserPropertyRole | null,
    draftListingId: resumeId ?? '',
  });

  function updateData(updates: Partial<typeof wizardData>) {
    setWizardData((prev) => ({ ...prev, ...updates }));
  }

  useEffect(() => {
    if (!resumeId) return;

    async function loadDraft() {
      try {
        const { apiFetch } = await import('@/lib/api');
        const draft = await apiFetch<any>(`/listings/${resumeId}/manage`);
        const role = await apiFetch<UserPropertyRole | null>(
          `/properties/${draft.propertyId}/me`,
        ).catch(() => null);

        setWizardData({
          title: draft.title ?? '',
          description: draft.description ?? '',
          kind: draft.kind ?? 'RENT',
          displayLocation: draft.displayLocation ?? '',
          stateId: draft.property?.stateId ?? 'e2rfoik4ho6hm3esesjf8f05',
          address: draft.property?.address ?? '',
          propertyType: draft.property?.propertyType ?? 'APARTMENT',
          unitIdentifier: draft.property?.unitIdentifier ?? '',
          bedrooms: draft.bedrooms ?? 1,
          bathrooms: draft.bathrooms ?? 1,
          priceNaira: draft.price?.amount?.toString() ?? '',
          period: draft.price?.period ?? 'YEARLY',
          isExistingProperty: true,
          propertyId: draft.propertyId,
          propertyRole: role,
          draftListingId: draft.id,
        });
        setStep(3);
      } catch (err) {
        await showAlert({
          title: 'Could not load draft',
          description: err instanceof Error ? err.message : 'Something went wrong.',
        });
        router.push('/dashboard/listings');
      } finally {
        setIsLoadingDraft(false);
      }
    }

    loadDraft();
  }, [resumeId, router, showAlert]);

  function handleStep1Complete(data: any) {
    updateData(data);
    setStep(2);
  }

  async function handleStep2Complete(
    propertyId: string,
    role: UserPropertyRole | null,
  ) {
    updateData({ propertyId, propertyRole: role });

    if (wizardData.draftListingId) {
      setStep(3);
      return;
    }

    try {
      const { apiFetch } = await import('@/lib/api');

      const payload: any = {
        kind: wizardData.kind,
        title: wizardData.title,
        description: wizardData.description,
        displayLocation: wizardData.displayLocation,
        bedrooms: wizardData.bedrooms,
        bathrooms: wizardData.bathrooms,
        unitIdentifier: wizardData.unitIdentifier || undefined,
        price: {
          amountNaira: Number(wizardData.priceNaira),
          currency: 'NGN',
          period: wizardData.period,
        },
        relationshipType,
      };

      if (propertyId === 'NEW') {
        payload.propertyType = wizardData.propertyType;
        payload.countryId = 't9rtubd7sr6jqa2nwe7ceffk';
        payload.stateId = wizardData.stateId;
        payload.address = wizardData.address;
      } else {
        payload.propertyId = propertyId;
      }

      const draft = await apiFetch<{ id: string }>('/listings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      updateData({ draftListingId: draft.id });
      setStep(3);
    } catch (err) {
      await showAlert({
        title: 'Could not create listing',
        description: err instanceof Error ? err.message : 'Something went wrong.',
      });
    }
  }

  if (isLoadingDraft) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-secondary-text">Loading draft…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-12 px-4">
      <div className="mb-10 flex items-center">
        {[
          { num: 1, label: 'Details' },
          { num: 2, label: 'Property' },
          { num: 3, label: 'Photos' },
        ].map((s, i) => (
          <Fragment key={s.num}>
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-colors ${step >= s.num
                    ? 'bg-primary text-white'
                    : 'bg-background text-secondary-text'
                  }`}
              >
                {step > s.num ? <Check className="h-5 w-5" /> : s.num}
              </div>
              <span
                className={`mt-2 text-xs font-medium ${step >= s.num ? 'text-primary-text' : 'text-secondary-text'
                  }`}
              >
                {s.label}
              </span>
            </div>
            {i < 2 && (
              <div
                className={`mx-4 h-0.5 flex-1 ${step > s.num ? 'bg-primary' : 'bg-background'}`}
              />
            )}
          </Fragment>
        ))}
      </div>

      <div className="rounded-3xl border border-outline-color bg-white p-6 sm:p-8">
        {step === 1 && (
          <Step1Details
            initialData={wizardData}
            onSubmit={handleStep1Complete}
            onBack={() => router.push('/dashboard/listings')}
          />
        )}

        {step === 2 && (
          <Step2PropertyMatch
            initialData={wizardData}
            onSubmit={handleStep2Complete}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <Step3Photos
            draftListingId={wizardData.draftListingId}
            role={wizardData.propertyRole}
            onBack={resumeId ? undefined : () => setStep(2)}
          />
        )}
      </div>
    </div>
  );
}