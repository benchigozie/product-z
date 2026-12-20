'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2, CheckCircle2, Loader2, MoreHorizontal, Plus, Users,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';
import type { OwnedProperty } from '@/types/property';
import CustomPageLoader from '@/components/general/CustomPageLoader';

export default function PropertiesPage() {
  const [properties, setProperties] = useState<OwnedProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<OwnedProperty[]>('/properties/mine');
        setProperties(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load properties');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <CustomPageLoader />
    );
  }

  const incomplete = properties.filter((p) => !p.isSetupComplete);
  const complete = properties.filter((p) => p.isSetupComplete);

  const totalUnits = complete.reduce((sum, p) => sum + p.unitCount, 0);
  const totalOccupied = complete.reduce((sum, p) => sum + p.occupiedCount, 0);
  const totalAvailable = complete.reduce((sum, p) => sum + p.availableCount, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">Landlord workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary-text">Properties</h1>
          <p className="mt-1 max-w-2xl text-sm text-secondary-text">
            Manage the properties and units associated with your account.
          </p>
        </div>
        <Link
          href="/dashboard/properties/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          <Plus size={17} />
          Add property
        </Link>
      </div>

      {/* Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total properties" value={complete.length} icon={Building2} />
        <StatCard label="Occupied units" value={totalOccupied} icon={Users} />
        <StatCard label="Available units" value={totalAvailable} icon={Building2} />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Incomplete properties */}
      {incomplete.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/40">
          <div className="border-b border-amber-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-amber-900">Needs setup</h2>
            <p className="mt-0.5 text-xs text-amber-800">
              These properties won't appear in listings until setup is complete.
            </p>
          </div>
          <div className="divide-y divide-amber-200/60">
            {incomplete.map((property) => (
              <div
                key={property.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary-text">
                    {property.name ?? 'Untitled property'}
                  </p>
                  <p className="mt-1 text-xs text-secondary-text">
                    {property.propertyType}
                    {property.address && ` · ${property.address}`}
                  </p>
                </div>
                <Link
                  href={`/dashboard/properties/${property.id}/setup`}
                  className="rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Continue setup
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complete properties */}
      <div className="overflow-hidden rounded-2xl border border-outline-color bg-white">
        <div className="border-b border-outline-color px-5 py-4">
          <h2 className="text-sm font-semibold text-primary-text">Your properties</h2>
          <p className="mt-0.5 text-xs text-secondary-text">
            Properties currently associated with your landlord account
          </p>
        </div>

        {complete.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="mx-auto h-8 w-8 text-secondary-text" />
            <p className="mt-4 text-sm font-semibold text-primary-text">No properties yet</p>
            <p className="mt-1 text-sm text-secondary-text">
              Add your first property to get started.
            </p>
            <Link
              href="/dashboard/properties/new"
              className="mt-4 inline-block rounded-full bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Add property
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-outline-color">
            {complete.map((property) => (
              <div
                key={property.id}
                className="flex flex-col gap-4 px-5 py-5 hover:bg-background/60 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary sm:flex">
                    <Building2 size={21} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-primary-text">
                        {property.name ?? 'Untitled property'}
                      </h3>
                      <VerificationBadge status={property.verificationStatus} />
                    </div>
                    <p className="mt-1 text-sm text-secondary-text">
                      {property.propertyType}
                      {property.address && ` · ${property.address}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-8 lg:w-56">
                  <MiniStat label="Units" value={property.unitCount} />
                  <MiniStat label="Occupied" value={property.occupiedCount} />
                  <MiniStat label="Available" value={property.availableCount} />
                </div>

                <button
                  type="button"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-secondary-text hover:bg-background hover:text-primary-text"
                >
                  <MoreHorizontal size={19} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label, value, icon: Icon,
}: { label: string; value: number; icon: typeof Building2 }) {
  return (
    <div className="rounded-2xl border border-outline-color bg-white p-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon size={18} />
      </div>
      <p className="mt-4 text-2xl font-bold text-primary-text">{value}</p>
      <p className="mt-1 text-sm text-secondary-text">{label}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-secondary-text">{label}</p>
      <p className="mt-1 text-sm font-semibold text-primary-text">{value}</p>
    </div>
  );
}

function VerificationBadge({ status }: { status: string }) {
  let styles = 'bg-gray-100 text-gray-600';
  let label = 'Not verified';

  if (status === 'VERIFIED') {
    styles = 'bg-primary-soft text-primary';
    label = 'Verified';
  } else if (status === 'PENDING') {
    styles = 'bg-amber-50 text-amber-700';
    label = 'Pending';
  }

  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}>
      {label}
    </span>
  );
}