import { apiFetch } from './api';

type PresignResponse = {
  mediaId: string;
  uploadUrl: string;
  publicUrl: string;
};

export async function uploadListingPhoto(file: File): Promise<string> {
  // 1. Get presigned URL
  const presign = await apiFetch<PresignResponse>('/media/presign', {
    method: 'POST',
    body: JSON.stringify({
      contentType: file.type,
      sizeBytes: file.size,
      purpose: 'LISTING_PHOTO',
    }),
  });

  // 2. Upload file directly to S3/MinIO
  const uploadRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!uploadRes.ok) {
    throw new Error('Failed to upload image to storage');
  }

  // 3. Confirm upload with our backend
  await apiFetch('/media/confirm', {
    method: 'POST',
    body: JSON.stringify({ mediaId: presign.mediaId }),
  });

  return presign.mediaId;
}