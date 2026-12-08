import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { ListingDetailView } from '@/components/listings/ListingDetailView';
import { getListing } from '@/lib/listings';
export const dynamic = 'force-dynamic';

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let listing;
  try {
    listing = await getListing(id);
  } catch {
    notFound();
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <Link
            href="/listings"
            className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-secondary-text transition-colors hover:text-primary"
          >
            ← Back to listings
          </Link>

          <ListingDetailView listing={listing} />
        </div>
      </main>
    </>
  );
}