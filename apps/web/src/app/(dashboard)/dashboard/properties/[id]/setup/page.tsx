'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { PropertySetupWizard } from '@/components/properties/PropertySetupWizard';
import { apiFetch } from '@/lib/api';
import { useModal } from '@/components/ui/ModalProvider';
import type { OwnedProperty } from '@/types/property';

const STANDALONE_TYPES = ['APARTMENT', 'HOUSE', 'SHOP', 'OFFICE', 'LAND'];

export default function ResumeSetupPage() {
  const params = useParams();
  const router = useRouter();
  const { showAlert } = useModal();
  const propertyId = params.id as string;

  const [property, setProperty] = useState<OwnedProperty | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const all = await apiFetch<OwnedProperty[]>('/properties/mine');
        const found = all.find((p) => p.id === propertyId);
        if (!found) {
          await showAlert({
            title: 'Property not found',
            description: 'You may not have access to this property.',
          });
          router.push('/dashboard/properties');
          return;
        }
        if (found.isSetupComplete) {
          router.push('/dashboard/properties');
          return;
        }
        setProperty(found);
      } catch (err) {
        await showAlert({
          title: 'Could not load property',
          description: err instanceof Error ? err.message : 'Something went wrong.',
        });
        router.push('/dashboard/properties');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [propertyId, router, showAlert]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-secondary-text">Loading…</p>
      </div>
    );
  }

  if (!property) return null;

  const isStandalone = STANDALONE_TYPES.includes(property.propertyType);

  return (
    <PropertySetupWizard
      existingPropertyId={property.id}
      initialData={{
        nature: isStandalone ? 'STANDALONE' : property.propertyType,
        standaloneType: isStandalone ? property.propertyType : '',
        name: property.name ?? '',
        address: property.address ?? '',
        street: property.street ?? '',
        houseNumber: property.houseNumber ?? '',
        landmark: property.landmark ?? '',
        unitIdentifier: property.unitIdentifier ?? '',
        unitSpecs: property.pendingUnitSpecs ?? [],
      }}
    />
  );
}