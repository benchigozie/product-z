'use client';

import { useState, useEffect, Fragment } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Check } from 'lucide-react';

import { Step1Details } from '@/components/listings/create/Step1Details';
import { Step3Photos } from '@/components/listings/create/Step3Photos';
import { useModal } from '@/components/ui/ModalProvider';

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;

  const { showAlert } = useModal();

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    kind: 'RENT' as 'RENT' | 'SALE',
    displayLocation: '',
    address: '',
    propertyType: '',
    unitIdentifier: '',
    bedrooms: 1,
    bathrooms: 1,
    priceNaira: '',
    period: 'YEARLY' as 'MONTHLY' | 'YEARLY' | 'TOTAL',
    status: '',
  });

  useEffect(() => {
    async function loadListing() {
      try {
        const { apiFetch } = await import('@/lib/api');
        const listing = await apiFetch<any>(`/listings/${listingId}/manage`);

        setFormData({
          title: listing.title ?? '',
          description: listing.description ?? '',
          kind: listing.kind ?? 'RENT',
          displayLocation: listing.displayLocation ?? '',
          address: listing.property?.address ?? '',
          propertyType: listing.property?.propertyType ?? '',
          unitIdentifier: listing.property?.unitIdentifier ?? '',
          bedrooms: listing.bedrooms ?? 1,
          bathrooms: listing.bathrooms ?? 1,
          priceNaira: listing.price?.amount?.toString() ?? '',
          period: listing.price?.period ?? 'YEARLY',
          status: listing.status,
        });
      } catch (err) {
        await showAlert({
          title: 'Could not load listing',
          description: err instanceof Error ? err.message : 'Something went wrong.',
        });
        router.push('/dashboard/listings');
      } finally {
        setIsLoading(false);
      }
    }

    loadListing();
  }, [listingId, router, showAlert]);

  function handleStep1Complete(data: any) {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(2);
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-secondary-text">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-12 px-4">
      <div className="mb-10 flex items-center">
        {[
          { num: 1, label: 'Details' },
          { num: 2, label: 'Photos' },
        ].map((s, i) => (
          <Fragment key={s.num}>
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  step >= s.num
                    ? 'bg-primary text-white'
                    : 'bg-background text-secondary-text'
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
            {i < 1 && (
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
            initialData={formData}
            onSubmit={handleStep1Complete}
            onBack={() => router.push('/dashboard/listings')}
            editMode
          />
        )}

        {step === 2 && (
          <Step3Photos
            draftListingId={listingId}
            role={null}
            onBack={() => setStep(1)}
            editMode
            initialData={formData}
          />
        )}
      </div>
    </div>
  );
}