import Image from 'next/image';

import { IMAGE_OPTIMISER_HOSTS } from '@/lib/env';
import { cn } from '@/lib/utils';

/**
 * A product photograph.
 *
 * ## Why this component exists
 *
 * Product images can come from two places: Cloudinary (uploaded through the admin)
 * or any URL the owner pasted. `next/image` refuses to optimise a host that is not in
 * `next.config.ts`, and it throws rather than degrading — so a single unlisted image
 * URL would break an entire page.
 *
 * The rule here is therefore:
 *
 *   • Cloudinary, or an explicitly allow-listed host → `next/image`, which resizes
 *     and serves AVIF/WebP. This is the path nearly every image takes, and it is
 *     what keeps the catalogue fast on a phone.
 *   • Any other host → a plain `<img>` with `loading="lazy"`. Slightly heavier, but
 *     it renders. Allowing `**` in the config instead would let any URL be fetched by
 *     the server, which is not a trade worth making for an edge case.
 *   • No image → a labelled placeholder. A grey rectangle teaches a customer nothing;
 *     the brand and a subtle glyph at least say "this product has no photo yet".
 */

function hostIsOptimisable(url: string): boolean {
  try {
    const { hostname, protocol } = new URL(url);
    return protocol === 'https:' && IMAGE_OPTIMISER_HOSTS.includes(hostname);
  } catch {
    return false;
  }
}

export interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  /** Rendered at this size; the container decides the aspect ratio. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** `contain` shows the whole item (a plug, a tap); `cover` fills a card. */
  fit?: 'cover' | 'contain';
}

export function ProductImage({
  src,
  alt,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  priority = false,
  className,
  fit = 'cover',
}: ProductImageProps) {
  const fitClass = fit === 'cover' ? 'object-cover' : 'object-contain p-2';

  if (!src) {
    return <ProductImagePlaceholder label={alt} className={className} />;
  }

  if (!hostIsOptimisable(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- an unlisted host cannot
      // be optimised by next/image; see the note at the top of this file.
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cn('h-full w-full bg-slate-50', fitClass, className)}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn('bg-slate-50', fitClass, className)}
    />
  );
}

/** Shown when a product has no photograph. Sized by its parent. */
export function ProductImagePlaceholder({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-50 text-slate-300',
        className,
      )}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label ? `${label} — لا تتوفر صورة` : undefined}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
        <path
          d="M4 7a2 2 0 0 1 2-2h1.5l1-1.5h7l1 1.5H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="11.5" r="3" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
