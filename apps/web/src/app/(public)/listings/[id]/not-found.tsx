import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function ListingNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pt-24">
        <h1 className="text-2xl font-semibold text-primary-text">
          Listing not found
        </h1>
        <p className="mt-2 text-sm text-secondary-text">
          This listing may have been removed or is no longer active.
        </p>
        <Link
          href="/listings"
          className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          Browse listings
        </Link>
      </main>
    </>
  );
}