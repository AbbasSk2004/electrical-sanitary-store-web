'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';

import { ProductForm, ProductFormSkeleton } from '@/components/admin/product-form';
import { PageHeader, QueryError } from '@/components/admin/screen';
import { adminApi } from '@/lib/api/admin';

/**
 * Edit a product.
 *
 * Loads the product by id and hands it to the shared form. The `key` on the form
 * matters: without it, navigating between two products would keep the first one's
 * values in the form state, because React would reuse the component instance.
 */
export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const productQuery = useQuery({
    queryKey: ['admin', 'products', productId],
    queryFn: () => adminApi.products.get(productId),
    enabled: Boolean(productId),
  });

  if (productQuery.isPending) {
    return (
      <>
        <PageHeader title="تعديل منتج" />
        <ProductFormSkeleton />
      </>
    );
  }

  if (productQuery.isError) {
    return (
      <>
        <PageHeader title="تعديل منتج" />
        <QueryError error={productQuery.error} onRetry={() => void productQuery.refetch()} />
      </>
    );
  }

  return <ProductForm key={productQuery.data.id} product={productQuery.data} />;
}
