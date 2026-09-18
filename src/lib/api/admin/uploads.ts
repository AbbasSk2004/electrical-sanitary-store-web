import { requestMultipart } from '../api';

/**
 * Admin uploads.
 *
 * `multipart/form-data` is the one body that cannot go through `request`: the
 * browser must set `Content-Type` itself so it can append the multipart boundary.
 * The transport — credentials, CSRF header, envelope unwrapping, error mapping —
 * is shared with every other call via `requestMultipart` in `../api`, so there is
 * exactly one implementation of it.
 */
export const uploadsApi = {
  /**
   * Store an image and receive its URL and provider id.
   *
   * Storing and attaching are separate steps on purpose: the owner can change
   * their mind, and nothing is written to the image host until a product or the
   * logo actually references it.
   */
  image(file: File): Promise<{ imageUrl: string; publicId: string }> {
    const form = new FormData();
    form.append('file', file);

    return requestMultipart<{ imageUrl: string; publicId: string }>(
      '/api/admin/uploads/image',
      form,
    );
  },
};
