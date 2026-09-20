import { adminApi } from '@/lib/api/admin';

/**
 * The image the owner has chosen but not yet committed.
 *
 * Held in component state, never sent anywhere on selection: a file is uploaded
 * only at the moment it is attached to a product or the store logo, so abandoning
 * a form costs nothing and leaves no orphan behind on the image host. A pasted URL
 * needs no upload at all — it is displayed, never claimed as ours.
 */
export interface StagedImage {
  file: File | null;
  url: string;
}

export const EMPTY_STAGED_IMAGE: StagedImage = { file: null, url: '' };

export function hasStagedImage(image: StagedImage): boolean {
  return Boolean(image.file) || image.url.trim().length > 0;
}

/**
 * Turn a staged choice into what the image endpoints expect.
 *
 * The **only** place a file reaches the image host from the admin: a chosen file is
 * uploaded and its `publicId` is kept so the asset can be deleted again; a pasted
 * URL is passed through untouched, because an image hosted elsewhere is displayed,
 * never claimed.
 */
export async function resolveImageSource(image: StagedImage): Promise<{
  imageUrl: string;
  publicId?: string;
}> {
  if (!image.file) {
    return { imageUrl: image.url.trim() };
  }

  const stored = await adminApi.uploads.image(image.file);
  return { imageUrl: stored.imageUrl, publicId: stored.publicId };
}

/**
 * Upload a staged file and attach it; if attaching fails, delete the file again.
 *
 * Without this, a database refusal after a successful upload would leave an asset
 * on the image host that no row references — one orphan per failed save. The
 * cleanup is best effort and deliberately does not replace the original error: the
 * caller must see why the save failed, not why the cleanup did.
 */
export async function uploadAndAttach<T>(
  image: StagedImage,
  attach: (source: { imageUrl: string; publicId?: string }) => Promise<T>,
): Promise<T> {
  const source = await resolveImageSource(image);

  try {
    return await attach(source);
  } catch (error) {
    if (source.publicId) {
      try {
        await adminApi.uploads.discard(source.publicId);
      } catch {
        // Nothing more the caller can do; the server logs the orphaned id.
      }
    }
    throw error;
  }
}
