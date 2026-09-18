import { ProductGridSkeleton } from '@/components/public/skeletons';

/**
 * The catalogue's loading state.
 *
 * A skeleton rather than a spinner: it shows the shape of what is coming, so the page
 * does not visibly jump when the data lands. The grid dimensions here match
 * `ProductGrid` exactly, which is what makes the swap invisible.
 *
 * ## Why this file lives in `(list)/`
 *
 * A `loading.tsx` creates a Suspense boundary around **its segment and everything
 * below it**. Placed at `products/loading.tsx`, it also wrapped `products/[slug]` —
 * and that is what made a missing product answer HTTP 200: the boundary let Next flush
 * the shell (and the status) before the detail page had run, so the `notFound()` it
 * threw afterwards could only swap the streamed body for the not-found UI. The
 * response was already committed as a success.
 *
 * Scoping the boundary to the catalogue list fixes that at its cause: `/products` keeps
 * its skeleton, while `/products/[slug]` has no boundary above it and therefore cannot
 * be flushed until it has either found its product or answered a real 404.
 *
 * `(list)` is a route group — it adds no URL segment, so the catalogue is still
 * `/products`.
 */
export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="h-8 w-56 animate-pulse rounded-md bg-slate-200/70" />
        <div className="h-4 w-80 animate-pulse rounded-md bg-slate-200/70" />
      </div>
      <ProductGridSkeleton count={12} />
    </div>
  );
}
