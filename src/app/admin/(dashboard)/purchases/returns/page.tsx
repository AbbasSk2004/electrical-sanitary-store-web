'use client';

import { PurchasesListPage } from '@/components/admin/purchases-list';

/** Goods sent back to suppliers — the same list, in returns mode. */
export default function PurchaseReturnsPage() {
  return <PurchasesListPage mode="returns" />;
}
