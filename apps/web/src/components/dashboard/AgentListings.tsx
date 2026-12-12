'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Plus,
  Loader2,
  Home,
  PauseCircle,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { useModal } from '@/components/ui/ModalProvider';

type MyListing = {
  id: string;
  title: string;
  displayLocation: string;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'PENDING_REVIEW' | 'FILLED' | 'EXPIRED' | 'WITHDRAWN';
  kind: 'RENT' | 'SALE';
  price?: { amount: number; period: string };
  createdAt: string;
};

export default function MyListingsPage() {
  const [listings, setListings] = useState<MyListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showConfirm, showAlert } = useModal();

  useEffect(() => {
    async function fetchListings() {
      try {
        const data = await apiFetch<MyListing[]>('/listings/me');
        setListings(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load listings');
      } finally {
        setIsLoading(false);
      }
    }
    fetchListings();
  }, []);

  async function handleDelete(id: string) {
    await showConfirm({
      title: 'Delete this draft?',
      description: 'This will permanently delete the draft. This cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      successTitle: 'Draft deleted',
      successDescription: 'The draft listing has been permanently removed.',
      action: async () => {
        await apiFetch(`/listings/${id}`, { method: 'DELETE' });
        setListings((prev) => prev.filter((l) => l.id !== id));
      },
    });
  }

  async function handleWithdraw(id: string) {
    await showConfirm({
      title: 'Withdraw this listing?',
      description:
        'The listing will be removed from public view. You can republish it later from your dashboard.',
      variant: 'danger',
      confirmLabel: 'Withdraw',
      successTitle: 'Listing withdrawn',
      successDescription: 'The listing is no longer visible to the public.',
      action: async () => {
        await apiFetch(`/listings/${id}/withdraw`, { method: 'POST' });
        setListings((prev) =>
          prev.map((l) =>
            l.id === id ? { ...l, status: 'WITHDRAWN' as const } : l,
          ),
        );
      },
    });
  }

  async function handleRepublish(id: string) {
    await showConfirm({
      title: 'Republish this listing?',
      description:
        'The listing will become publicly visible again with a fresh 30-day window.',
      confirmLabel: 'Republish',
      successTitle: 'Listing republished',
      successDescription: 'Your listing is live again.',
      action: async () => {
        await apiFetch(`/listings/${id}/reactivate`, { method: 'POST' });
        setListings((prev) =>
          prev.map((l) =>
            l.id === id ? { ...l, status: 'ACTIVE' as const } : l,
          ),
        );
      },
    });
  }

  const activeListings = listings.filter((l) => l.status === 'ACTIVE').length;
  const pendingListings = listings.filter((l) => l.status === 'PENDING_REVIEW').length;
  const draftListings = listings.filter((l) => l.status === 'DRAFT').length;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">Workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary-text">
            Your Listings
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Manage the properties you have listed.
          </p>
        </div>

        <Link
          href="/dashboard/listings/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          <Plus size={17} />
          Add listing
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <ListingStat label="Active listings" value={activeListings.toString()} icon={CheckCircle2} />
        <ListingStat label="Pending review" value={pendingListings.toString()} icon={Clock} />
        <ListingStat label="Drafts" value={draftListings.toString()} icon={PauseCircle} />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-outline-color bg-white">
        <div className="flex items-center justify-between border-b border-outline-color px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-primary-text">All Listings</h2>
            <p className="mt-0.5 text-xs text-secondary-text">{listings.length} properties</p>
          </div>
        </div>

        {listings.length === 0 ? (
          <div className="p-12 text-center">
            <Home className="mx-auto h-8 w-8 text-secondary-text" />
            <p className="mt-4 text-sm font-semibold text-primary-text">No listings yet</p>
            <p className="mt-1 text-sm text-secondary-text">Create your first listing to get started.</p>
            <Link
              href="/dashboard/listings/new"
              className="mt-4 inline-block rounded-full bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Add listing
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-outline-color">
            {listings.map((listing) => (
              <div
                key={listing.id}
                className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-background/60 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="hidden h-14 w-20 shrink-0 items-center justify-center rounded-xl bg-primary-soft sm:flex">
                    <Home className="h-5 w-5 text-primary" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        href={
                          listing.status === 'DRAFT'
                            ? `/dashboard/listings/new?id=${listing.id}`
                            : `/listings/${listing.id}`
                        }
                        className="truncate text-sm font-semibold text-primary-text hover:underline"
                      >
                        {listing.title}
                      </Link>
                      <StatusBadge status={listing.status} />
                    </div>
                    <p className="mt-1 truncate text-sm text-secondary-text">
                      {listing.displayLocation}
                    </p>
                    <p className="mt-1 text-sm font-medium text-primary-text capitalize">
                      {listing.kind === 'RENT' ? 'For Rent' : 'For Sale'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {listing.status === 'DRAFT' ? (
                    <>
                      <Link
                        href={`/dashboard/listings/new?id=${listing.id}`}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
                      >
                        Resume
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(listing.id)}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </>
                  ) : listing.status === 'ACTIVE' || listing.status === 'PAUSED' ? (
                    <>
                      <Link
                        href={`/listings/${listing.id}`}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
                      >
                        View
                      </Link>
                      <Link
                        href={`/dashboard/listings/${listing.id}/edit`}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-primary-text hover:bg-background"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleWithdraw(listing.id)}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Withdraw
                      </button>
                    </>
                  ) : listing.status === 'PENDING_REVIEW' ? (
                    <>
                      <Link
                        href={`/listings/${listing.id}`}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
                      >
                        View
                      </Link>
                      <span className="px-4 py-2 text-sm text-secondary-text">
                        Under review
                      </span>
                    </>
                  ) : listing.status === 'WITHDRAWN' || listing.status === 'EXPIRED' ? (
                    <>
                      <Link
                        href={`/listings/${listing.id}`}
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRepublish(listing.id)}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
                      >
                        Republish
                      </button>
                    </>
                  ) : (
                    <Link
                      href={`/listings/${listing.id}`}
                      className="rounded-lg px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
                    >
                      View
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ListingStat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof CheckCircle2;
}) {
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

function StatusBadge({ status }: { status: MyListing['status'] }) {
  let styles = 'bg-gray-100 text-gray-600';
  if (status === 'ACTIVE') styles = 'bg-primary-soft text-primary';
  else if (status === 'PENDING_REVIEW') styles = 'bg-amber-50 text-amber-700';
  else if (status === 'DRAFT') styles = 'bg-blue-50 text-blue-700';
  else if (status === 'PAUSED') styles = 'bg-gray-100 text-gray-600';
  else if (status === 'FILLED' || status === 'EXPIRED') styles = 'bg-red-50 text-red-700';
  else if (status === 'WITHDRAWN') styles = 'bg-gray-100 text-gray-500';

  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}>
      {status.replace('_', ' ')}
    </span>
  );
}