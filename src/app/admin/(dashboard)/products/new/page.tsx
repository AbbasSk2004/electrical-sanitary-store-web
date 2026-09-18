'use client';

import { ProductForm } from '@/components/admin/product-form';

/**
 * Create a product.
 *
 * A thin wrapper: the form itself is shared with the edit screen so the two can never
 * drift apart in validation or layout — which is how "the create form accepts it but
 * the edit form does not" bugs happen.
 */
export default function NewProductPage() {
  return <ProductForm />;
}
