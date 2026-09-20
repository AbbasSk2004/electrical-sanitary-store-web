import { request, requestMultipart } from '../api';

/**
 * Admin uploads.
 *
 * `multipart/form-data` is the one body that cannot go through `request`: the
 * browser must set `Content-Type` itself so it can append the multipart boundary.
 * The transport — credentials, CSRF header, envelope unwrapping, error mapping —
 * is shared with every other call via `requestMultipart` in `../api`, so there is
 * exactly one implementation of it.
 */

/**
 * How long an upload may take before the browser gives up on it.
 *
 * The API enforces the same ten seconds on its side; this is the client's own
 * backstop, so a dropped connection cannot leave the owner looking at a spinner
 * forever. On timeout the request is aborted — nothing was saved, and the owner is
 * told so.
 */
const UPLOAD_TIMEOUT_MS = 10_000;

export const uploadsApi = {
  /**
   * Store an image and receive its URL and provider id.
   *
   * Storing and attaching are separate steps on purpose: the owner can change
   * their mind, and nothing is written to the image host until a product or the
   * logo actually references it.
   */
  async image(file: File): Promise<{ imageUrl: string; publicId: string }> {
    const form = new FormData();
    form.append('file', file);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

    try {
      return await requestMultipart<{ imageUrl: string; publicId: string }>(
        '/api/admin/uploads/image',
        form,
        { signal: controller.signal },
      );
    } finally {
      clearTimeout(timer);
    }
  },

  /**
   * Delete an asset that was uploaded but could not be attached.
   *
   * Best effort by design — the endpoint answers 200 even when the provider
   * delete fails. Callers use this only on an error path, and must not let a
   * cleanup failure replace the original error.
   */
  discard(publicId: string): Promise<{ discarded: true }> {
    return request('/api/admin/uploads/image/discard', {
      method: 'POST',
      body: { publicId },
      authenticated: true,
    });
  },
};
