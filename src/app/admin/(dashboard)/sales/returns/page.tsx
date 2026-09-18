'use client';

import { SalesListPage } from '@/components/admin/sales-list';

/**
 * Customer returns.
 *
 * Reuses the sales list in "returns" mode rather than duplicating the table, the date
 * filter and the pagination. The two lists differ only in which endpoint they call and
 * which columns matter, so a separate implementation would be two places to fix the
 * same bug.
 */
export default function SalesReturnsPage() {
  return <SalesListPage mode="returns" />;
}
