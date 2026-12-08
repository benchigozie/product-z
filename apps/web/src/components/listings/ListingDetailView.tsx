'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
    CheckCircle2,
    MapPin,
    BedDouble,
    Bath,
    Ruler,
    PlayCircle,
    Bookmark,
    Calendar,
    Zap,
    Droplets,
    Waves,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

import { formatNairaShort } from '@/lib/price';
import { useAuth } from '@/context/AuthContext';
import type { ListingDetail } from '@/types/listing';



export function ListingDetailView({ listing }: { listing: ListingDetail }) {
    const { user } = useAuth();
    const [activePhotoIndex, setActivePhotoIndex] = useState(0);
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);

    const photos = listing.media.map((m) => m.url).filter(Boolean);
    const activePhoto = photos[activePhotoIndex] ?? null;

    const overall = listing.intelligence?.overall;
    const categories = listing.intelligence?.categories;
    const flood = categories?.floodRisk ?? categories?.flooding;

    // Thumbnail logic: show max 5. If more than 5, the 5th is a "See all" button.
    const maxThumbs = 5;
    const hasMore = photos.length > maxThumbs;
    const visiblePhotos = hasMore ? photos.slice(0, maxThumbs) : photos;
    const remainingCount = photos.length - maxThumbs;

    return (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
            {/* LEFT COLUMN */}
            <div className="space-y-8">
                {/* Gallery */}
                <div className="space-y-3">
                    <div className="relative w-full overflow-hidden rounded-3xl bg-primary-soft aspect-[16/10] sm:aspect-[16/9]">
                        {activePhoto ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={activePhoto}
                                alt={listing.title}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full items-center justify-center text-sm text-secondary-text">
                                No photo
                            </div>
                        )}

                        {/* Chevrons */}
                        {photos.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setActivePhotoIndex((prev) =>
                                            prev === 0 ? photos.length - 1 : prev - 1,
                                        );
                                    }}
                                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-primary-text shadow-sm backdrop-blur transition-colors hover:bg-white"
                                    aria-label="Previous photo"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setActivePhotoIndex((prev) =>
                                            prev === photos.length - 1 ? 0 : prev + 1,
                                        );
                                    }}
                                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-primary-text shadow-sm backdrop-blur transition-colors hover:bg-white"
                                    aria-label="Next photo"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </>
                        )}

                        {listing.verification?.recordingUrl && (
                            <div className="absolute bottom-4 left-4">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                                    <PlayCircle className="h-3.5 w-3.5" />
                                    Virtual inspection available
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Responsive Thumbnails */}
                    {photos.length > 1 && (
                        <div className="grid grid-cols-5 gap-2">
                            {visiblePhotos.map((url, i) => {
                                const isLastAndMore = hasMore && i === maxThumbs - 1;

                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => {
                                            if (isLastAndMore) {
                                                setIsGalleryOpen(true);
                                            } else {
                                                setActivePhotoIndex(i);
                                            }
                                        }}
                                        className={`group relative aspect-[16/9] overflow-hidden rounded-lg border-2 transition-colors sm:rounded-xl ${i === activePhotoIndex && !isLastAndMore
                                                ? 'border-primary'
                                                : 'border-transparent hover:border-outline-color'
                                            }`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={url}
                                            alt={`${listing.title} photo ${i + 1}`}
                                            className="h-full w-full object-cover"
                                        />

                                        {isLastAndMore && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white backdrop-blur-sm transition-colors group-hover:bg-black/70">
                                                <span className="text-sm font-semibold">+{remainingCount}</span>
                                                <span className="text-[10px] uppercase tracking-wider">See all</span>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Title & Location */}
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        {listing.verification && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                                <CheckCircle2 className="h-3 w-3" />
                                Landlord verified
                            </span>
                        )}
                        {listing.verification?.publishedAt && (
                            <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-secondary-text">
                                Virtual inspection {formatDate(listing.verification.publishedAt)}
                            </span>
                        )}
                    </div>

                    <h1 className="mt-3 text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
                        {listing.title}
                    </h1>

                    <p className="mt-2 flex items-center gap-1.5 text-sm text-secondary-text">
                        <MapPin className="h-4 w-4" />
                        {listing.displayLocation}
                    </p>
                </div>

                {/* Mobile Price & CTAs (Hidden on Desktop) */}
                <div className="block lg:hidden space-y-4">
                    {listing.price && (
                        <div className="flex items-baseline gap-1">
                            <p className="text-3xl font-bold text-primary-text">
                                {formatNairaShort(listing.price.amount)}
                            </p>
                            <p className="text-sm font-medium text-secondary-text">
                                {periodSuffix(listing.price.period)}
                            </p>
                        </div>
                    )}

                    <div className="flex gap-3">
                        {user ? (
                            <Link
                                href={`/listings/${listing.id}/book`}
                                className="block w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                            >
                                Book an inspection
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                className="block w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                            >
                                Sign in to book
                            </Link>
                        )}
                        <button
                            type="button"
                            className="flex w-full items-center justify-center gap-2 rounded-full border border-outline-color py-3 text-sm font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary"
                        >
                            <Bookmark className="h-4 w-4" />
                            Add to interests
                        </button>
                    </div>
                </div>

                {/* Description */}
                {listing.description && (
                    <section>
                        <h2 className="mb-2 text-base font-semibold text-primary-text">
                            About this property
                        </h2>
                        <p className="whitespace-pre-line text-sm leading-7 text-secondary-text">
                            {listing.description}
                        </p>
                    </section>
                )}

                {/* Details */}
                <section>
                    <h2 className="mb-3 text-base font-semibold text-primary-text">
                        Details
                    </h2>
                    <div className="flex flex-wrap gap-3">
                        {listing.bedrooms !== null && (
                            <DetailPill icon={BedDouble} label={`${listing.bedrooms} bedrooms`} />
                        )}
                        {listing.bathrooms !== null && (
                            <DetailPill icon={Bath} label={`${listing.bathrooms} bathrooms`} />
                        )}
                        {listing.sizeSqm !== null && (
                            <DetailPill icon={Ruler} label={`${listing.sizeSqm} sqm`} />
                        )}
                        <DetailPill
                            icon={Calendar}
                            label={listing.kind === 'RENT' ? 'For rent' : 'For sale'}
                        />
                    </div>
                </section>

                {/* Arya Score */}
                {overall?.score != null && (
                    <section>
                        <h2 className="mb-3 text-base font-semibold text-primary-text">
                            Arya Score
                        </h2>
                        <div className="rounded-2xl border border-outline-color bg-white p-5">
                            <div className="flex items-baseline justify-between">
                                <p className="text-sm text-secondary-text">
                                    Based on {listing.observations.length} resident observation
                                    {listing.observations.length === 1 ? '' : 's'}
                                </p>
                                <p className="text-3xl font-bold text-primary">
                                    {overall.score.toFixed(1)}
                                    <span className="text-sm font-medium text-secondary-text">
                                        {' '}/ 10
                                    </span>
                                </p>
                            </div>

                            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {categories?.power && (
                                    <CategoryScore
                                        icon={Zap}
                                        label="Power"
                                        score={categories.power.score}
                                    />
                                )}
                                {categories?.water && (
                                    <CategoryScore
                                        icon={Droplets}
                                        label="Water"
                                        score={categories.water.score}
                                    />
                                )}
                                {flood && (
                                    <CategoryScore
                                        icon={Waves}
                                        label="Flood"
                                        score={flood.score}
                                    />
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* Resident observations */}
                {listing.observations.length > 0 && (
                    <section>
                        <h2 className="mb-3 text-base font-semibold text-primary-text">
                            Recent observations
                        </h2>
                        <div className="space-y-2">
                            {listing.observations.map((o) => (
                                <div
                                    key={o.id}
                                    className="rounded-xl border border-outline-color bg-white px-4 py-3"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                            {o.category}
                                        </p>
                                        <p className="text-xs text-secondary-text">
                                            {formatDate(o.observedAt)}
                                        </p>
                                    </div>
                                    {o.description && (
                                        <p className="mt-1.5 text-sm text-primary-text">
                                            {o.description}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                                {/* Creator & Verifications */}
                                {listing.creator && (
                    <section>
                        <h2 className="mb-3 text-base font-semibold text-primary-text">
                            Verifications
                        </h2>
                        <div className="rounded-2xl border border-outline-color bg-white p-5 space-y-3">
                            {/* Creator */}
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                                    {(listing.creator.displayName ?? '?').charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-secondary-text">Listed by</p>
                                    <p className="truncate text-sm font-semibold text-primary-text">
                                        {listing.creator.displayName ?? 'Anonymous'}
                                        {listing.creator.roleOnProperty === 'LANDLORD' && listing.creator.roleVerified && (
                                            <span className="ml-2 text-xs font-medium text-primary">Landlord</span>
                                        )}
                                        {listing.creator.roleOnProperty === 'AGENT' && (
                                            <span className="ml-2 text-xs font-medium text-secondary-text">Agent</span>
                                        )}
                                        {listing.creator.roleOnProperty === 'TENANT' && listing.creator.roleVerified && (
                                            <span className="ml-2 text-xs font-medium text-primary">Tenant</span>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Verified checks */}
                            <div className="space-y-2 border-t border-outline-color pt-3">
                                {listing.creator.roleVerified && listing.creator.roleOnProperty && (
                                    <div className="flex items-center gap-2 text-sm text-primary-text">
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                                        <span className="capitalize">{listing.creator.roleOnProperty.toLowerCase()} relationship verified</span>
                                    </div>
                                )}
                                {listing.creator.idVerificationStatus === 'VERIFIED' && (
                                    <div className="flex items-center gap-2 text-sm text-primary-text">
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                                        <span>ID verified</span>
                                    </div>
                                )}
                                {listing.verification && (
                                    <div className="flex items-center gap-2 text-sm text-primary-text">
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                                        <span>
                                            Listing audited{listing.verification.publishedAt ? ` · ${formatDate(listing.verification.publishedAt)}` : ''}
                                        </span>
                                    </div>
                                )}
                                {!listing.creator.roleVerified &&
                                    listing.creator.idVerificationStatus !== 'VERIFIED' &&
                                    !listing.verification && (
                                        <p className="text-sm text-secondary-text">
                                            No verifications on record for this listing.
                                        </p>
                                    )}
                            </div>
                        </div>
                    </section>
                )}

                {/* Mobile Fees (Hidden on Desktop) */}
                {listing.fees.length > 0 && (
                    <section className="block lg:hidden border-t border-outline-color pt-6">
                        <h2 className="mb-3 text-base font-semibold text-primary-text">
                            Additional fees
                        </h2>
                        <div className="space-y-2">
                            {listing.fees.map((f) => (
                                <div key={f.id} className="flex items-center justify-between text-sm">
                                    <span className="text-secondary-text capitalize">
                                        {f.type.toLowerCase().replace(/_/g, ' ')}
                                    </span>
                                    <span className="font-semibold text-primary-text">
                                        {formatNairaShort(f.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {/* RIGHT COLUMN (Sticky on Desktop only) */}
            <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-3xl border border-outline-color bg-white p-6">
                    {listing.price && (
                        <>
                            <p className="text-3xl font-bold text-primary-text">
                                {formatNairaShort(listing.price.amount)}
                                <span className="text-sm font-medium text-secondary-text">
                                    {periodSuffix(listing.price.period)}
                                </span>
                            </p>
                            <div className="my-5 h-px bg-outline-color" />
                        </>
                    )}

                    {user ? (
                        <Link
                            href={`/listings/${listing.id}/book`}
                            className="block w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                        >
                            Book an inspection
                        </Link>
                    ) : (
                        <Link
                            href="/login"
                            className="block w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                        >
                            Sign in to book
                        </Link>
                    )}

                    <button
                        type="button"
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-outline-color py-3 text-sm font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary"
                    >
                        <Bookmark className="h-4 w-4" />
                        Add to interests
                    </button>

                    {listing.fees.length > 0 && (
                        <>
                            <div className="my-5 h-px bg-outline-color" />
                            <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-secondary-text">
                                    Additional fees
                                </p>
                                {listing.fees.map((f) => (
                                    <div
                                        key={f.id}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <span className="text-secondary-text capitalize">
                                            {f.type.toLowerCase().replace(/_/g, ' ')}
                                        </span>
                                        <span className="font-semibold text-primary-text">
                                            {formatNairaShort(f.amount)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </aside>

            {/* LIGHTBOX MODAL (See All) */}
            {isGalleryOpen && (
                <div className="fixed inset-0 z-50 flex flex-col bg-black/95">
                    <div className="flex items-center justify-between p-4 text-white">
                        <p className="text-sm font-medium">
                            {activePhotoIndex + 1} of {photos.length}
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsGalleryOpen(false)}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[activePhotoIndex]}
              alt=""
              className="max-h-full max-w-full object-contain"
            />

            {/* Lightbox Chevrons */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePhotoIndex((prev) =>
                      prev === 0 ? photos.length - 1 : prev - 1,
                    );
                  }}
                  className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePhotoIndex((prev) =>
                      prev === photos.length - 1 ? 0 : prev + 1,
                    );
                  }}
                  className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

                    <div className="flex gap-2 overflow-x-auto p-4 pb-8 scrollbar-hide">
                        {photos.map((url, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => setActivePhotoIndex(i)}
                                className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${i === activePhotoIndex ? 'border-primary' : 'border-transparent'
                                    }`}
                            >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={url} alt="" className="h-full w-full object-cover" />
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ... (Keep DetailPill, CategoryScore, periodSuffix, formatDate at the bottom exactly as they are) ...
function DetailPill({
    icon: Icon,
    label,
}: {
    icon: typeof BedDouble;
    label: string;
}) {
    return (
        <div className="inline-flex items-center gap-2 rounded-full border border-outline-color px-4 py-2 text-sm font-medium text-primary-text">
            <Icon className="h-4 w-4 text-secondary-text" />
            {label}
        </div>
    );
}

function CategoryScore({
    icon: Icon,
    label,
    score,
}: {
    icon: typeof Zap;
    label: string;
    score: number;
}) {
    return (
        <div className="rounded-xl bg-background p-3">
            <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-semibold text-primary-text">{label}</p>
            </div>
            <p className="mt-2 text-lg font-bold text-primary-text">
                {score.toFixed(1)}
                <span className="text-xs font-medium text-secondary-text"> / 10</span>
            </p>
        </div>
    );
}

function periodSuffix(period: string) {
    if (period === 'MONTHLY') return ' / month';
    if (period === 'YEARLY') return ' / year';
    return '';
}

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-NG', {
        month: 'short',
        year: 'numeric',
    });
}