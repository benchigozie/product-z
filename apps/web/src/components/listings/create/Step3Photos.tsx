'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Upload,
  X,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { uploadListingPhoto } from '@/lib/media';
import type { UserPropertyRole } from '@/types/listing';
import { useRouter } from 'next/navigation';

type Photo = { id: string; url: string; isNew?: boolean; mediaId?: string };

export function Step3Photos({
  draftListingId,
  role,
  onBack,
  editMode = false,
  initialData,
}: {
  draftListingId: string;
  role: UserPropertyRole | null;
  onBack?: () => void;
  editMode?: boolean;
  initialData?: any;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Load existing photos in edit mode
  useEffect(() => {
    if (!editMode || !draftListingId) return;
    async function loadPhotos() {
      try {
        const draft = await apiFetch<any>(`/listings/${draftListingId}/manage`);
        const existing = (draft.media ?? []).map((m: any) => ({
          id: m.mediaId,
          mediaId: m.mediaId,
          url: m.url,
          isNew: false,
        }));
        setPhotos(existing);
      } catch {
        // Ignore
      }
    }
    loadPhotos();
  }, [editMode, draftListingId]);

  useEffect(() => {
    if (!published) return;
    const timer = setTimeout(() => {
      router.push('/dashboard/listings');
    }, 15000);
    return () => clearTimeout(timer);
  }, [published, router]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setError(null);

    try {
      for (const file of files) {
        const mediaId = await uploadListingPhoto(file);
        setPhotos((prev) => [
          ...prev,
          {
            id: mediaId,
            mediaId,
            url: URL.createObjectURL(file),
            isNew: true,
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }

  async function removePhoto(index: number) {
    const photo = photos[index];

    if (!photo.isNew && photo.mediaId && editMode) {
      try {
        await apiFetch(`/listings/${draftListingId}/media/${photo.mediaId}`, {
          method: 'DELETE',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to remove photo');
        return;
      }
    }

    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (photos.length === 0) {
      setError('At least one photo is required.');
      return;
    }

    setIsPublishing(true);
    setError(null);

    try {
      if (editMode) {
        // PATCH details + attach new media
        const newMediaIds = photos.filter((p) => p.isNew).map((p) => p.id);

        await apiFetch(`/listings/${draftListingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: initialData.title,
            description: initialData.description,
            displayLocation: initialData.displayLocation,
            bedrooms: initialData.bedrooms,
            bathrooms: initialData.bathrooms,
            price: {
              amountNaira: Number(initialData.priceNaira),
              currency: 'NGN',
              period: initialData.period,
            },
          }),
        });

        if (newMediaIds.length > 0) {
          await apiFetch(`/listings/${draftListingId}/media`, {
            method: 'POST',
            body: JSON.stringify({ mediaIds: newMediaIds }),
          });
        }

        setPublished(true);
      } else {
        // New listing: attach media + publish
        const mediaIds = photos.map((p) => p.id);
        await apiFetch(`/listings/${draftListingId}/media`, {
          method: 'POST',
          body: JSON.stringify({ mediaIds }),
        });
        await apiFetch(`/listings/${draftListingId}/publish`, {
          method: 'POST',
        });
        setPublished(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
      setIsPublishing(false);
    }
  }

  if (published) {
    return (
      <div className="space-y-6 py-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
          <CheckCircle2 className="h-8 w-8 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-primary-text">
            {editMode ? 'Changes saved' : 'Listing published'}
          </h2>
          <p className="mt-2 mx-auto max-w-sm text-sm text-secondary-text">
            {editMode
              ? 'Your listing has been updated.'
              : 'Your listing is now live and visible to everyone on Product Z.'}
          </p>
        </div>
        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-center">
          <Link
            href={`/listings/${draftListingId}`}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            View listing
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/listings"
            className="inline-flex items-center justify-center rounded-full border border-outline-color px-6 py-2.5 text-sm font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const canSubmit =
    photos.length > 0 &&
    !isPublishing &&
    (editMode || (role?.canPublish ?? true));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-primary-text">
          {editMode ? 'Edit photos' : 'Photos & Publish'}
        </h2>
        <p className="mt-1 text-sm text-secondary-text">
          {editMode
            ? 'Add, remove, or replace photos.'
            : 'Upload at least one photo to finalise your listing.'}
        </p>
      </div>

      {!editMode && role && !role.canPublish && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Verification required
              </p>
              <p className="mt-1 text-sm text-amber-800">
                You need to verify your{' '}
                <strong>{role.role?.toLowerCase()}</strong> relationship with
                this property before you can publish.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border-2 border-dashed border-outline-color bg-background p-8 text-center">
        <input
          type="file"
          multiple
          accept="image/jpeg, image/png, image/webp"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
          id="photo-upload"
        />
        <label
          htmlFor="photo-upload"
          className="flex cursor-pointer flex-col items-center justify-center gap-2"
        >
          {isUploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : (
            <Upload className="h-8 w-8 text-secondary-text" />
          )}
          <span className="text-sm font-semibold text-primary-text">
            {isUploading ? 'Uploading...' : 'Click to upload photos'}
          </span>
          <span className="text-xs text-secondary-text">
            JPEG, PNG, or WEBP up to 10MB each
          </span>
        </label>
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div
              key={p.id}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-background"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-600">{error}</p>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-secondary-text hover:text-primary-text"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPublishing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {isPublishing
            ? 'Saving...'
            : editMode
              ? 'Save changes'
              : 'Publish listing'}
        </button>
      </div>
    </div>
  );
}