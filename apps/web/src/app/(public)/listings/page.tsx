import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function ListingsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pt-24">
        <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
          Listings
        </h1>
        <p className="mt-2 text-sm text-secondary-text">Coming soon.</p>
        <Link
          href="/"
          className="mt-8 text-sm font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          ← Back to home
        </Link>
      </main>
    </>
  );
}