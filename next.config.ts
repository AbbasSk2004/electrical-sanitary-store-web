import type { NextConfig } from 'next';

/**
 * Next.js configuration.
 *
 * Deliberately small. Most of what this application needs — routing, data fetching,
 * caching — is configured where it is used (per-page `fetch` options and Server
 * Components), not globally. A large `next.config` is usually a sign that decisions
 * have been moved away from the code that depends on them.
 */
const nextConfig: NextConfig = {
  // Surfaces double-render bugs and deprecated APIs during development rather than in
  // production.
  reactStrictMode: true,

  // The `X-Powered-By` header advertises the framework for no benefit.
  poweredByHeader: false,

  /**
   * Pins the workspace root to this directory.
   *
   * Without it Next walks up the tree looking for a lockfile and can decide the root
   * is an ancestor directory (a home folder, in a monorepo host) — which changes how
   * modules and the SWC binary are resolved, and produces confusing build failures.
   */
  turbopack: {
    root: process.cwd(),
  },
  outputFileTracingRoot: process.cwd(),

  images: {
    /**
     * Only hosts that serve product images are optimised through `next/image`:
     * Cloudinary (the configured object store) plus any host the owner has explicitly
     * allow-listed.
     *
     * The storefront can display an image from an arbitrary URL — the admin is allowed
     * to paste one — and `next/image` refuses to optimise an unlisted host. Rather than
     * allowing `**` here (which would let any URL be fetched by the server) the image
     * component falls back to a plain `<img>` for unlisted hosts. See
     * `components/public/product-image.tsx`.
     */
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      ...(process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '')
        .split(',')
        .map((host) => host.trim())
        .filter(Boolean)
        .map((hostname) => ({ protocol: 'https' as const, hostname })),
    ],
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
