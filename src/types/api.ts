/**
 * The API wire contract.
 *
 * ## Why these types are declared here instead of imported from the backend
 *
 * The two applications deploy separately: the browser bundle must not reach into
 * `../backend` (it would drag NestJS decorations and Prisma types into a client
 * build, and break the moment the two are deployed from different repositories).
 * The contract is therefore written out on this side, deliberately, and the
 * end-to-end tests on the backend side are what keep it honest.
 *
 * ## The money rule
 *
 * Every monetary field is a **decimal string** (`"12.50"`), matching what the API
 * sends. They are typed as `string` here so that a component cannot accidentally
 * do `price * quantity` with a float and produce a total that disagrees with the
 * ledger. Formatting is done by `lib/format.ts`.
 */

export type Money = string;

// ── Envelopes and paging ──────────────────────────────────────────────────────

/**
 * The API wraps every response. Declaring the shapes here — rather than in the HTTP
 * layer — keeps them part of the contract a reader can check in one file, and lets a
 * page type a prop without importing anything from `lib/`.
 */
export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiFailure {
  success: false;
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
  path: string;
  timestamp: string;
  /** Correlation id printed in the server's logs, for support follow-up. */
  requestId?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

// ── Shared ────────────────────────────────────────────────────────────────────

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type PublicAvailability = 'available' | 'out_of_stock';
export type StockMovementType =
  | 'OPENING_STOCK'
  | 'PURCHASE'
  | 'SALE'
  | 'SALE_RETURN'
  | 'PURCHASE_RETURN'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT';

export interface AdminProfile {
  id: string;
  username: string;
  lastLoginAt: string | null;
}

// ── Settings ──────────────────────────────────────────────────────────────────

export interface PublicStoreSettings {
  storeName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  whatsappNumber: string;
  phone: string;
  email: string;
  address: string;
  openingHours: string;
  currencyCode: string;
  currencySymbol: string;
  social: {
    facebook: string;
    instagram: string;
  };
}

export interface AdminStoreSettings extends PublicStoreSettings {
  defaultMinimumStock: number;
  /**
   * Cloudinary `public_id` of the current logo, or `''` when the logo is an external URL.
   * The admin form round-trips it so the API can tell which previous asset (if any) it
   * owns and may delete when the logo is replaced. Never part of the public projection.
   */
  logoPublicId: string;
}

// ── Public catalogue ──────────────────────────────────────────────────────────

export interface PublicProductListItem {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  brand: string | null;
  unit: string;
  sellingPrice: Money;
  availability: PublicAvailability;
  category: { id: string; name: string; slug: string } | null;
  primaryImageUrl: string | null;
}

export interface PublicProductDetail extends PublicProductListItem {
  description: string | null;
  images: Array<{ imageUrl: string; isPrimary: boolean }>;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
}

// ── Products ──────────────────────────────────────────────────────────────────

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  brand: string | null;
  unit: string;
  isActive: boolean;
  category: { id: string; name: string } | null;
  costPrice: Money;
  sellingPrice: Money;
  stockQuantity: number;
  minimumStock: number;
  stockStatus: StockStatus;
  primaryImageUrl: string | null;
  hasTransactions: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  publicId: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductDetail extends ProductListItem {
  description: string | null;
  images: ProductImage[];
}

export interface ProductOption {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  costPrice: Money;
  sellingPrice: Money;
  stockQuantity: number;
  isActive: boolean;
}

// ── Categories ────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryOption {
  id: string;
  name: string;
  isActive: boolean;
}

// ── Suppliers ─────────────────────────────────────────────────────────────────

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  isActive: boolean;
  purchaseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierOption {
  id: string;
  name: string;
  isActive: boolean;
}

// ── Inventory ─────────────────────────────────────────────────────────────────

export interface StockOverviewItem {
  id: string;
  name: string;
  sku: string | null;
  brand: string | null;
  unit: string;
  category: { id: string; name: string } | null;
  stockQuantity: number;
  minimumStock: number;
  costPrice: Money;
  sellingPrice: Money;
  inventoryValue: Money;
  stockStatus: StockStatus;
  isActive: boolean;
}

export interface StockMovement {
  id: string;
  type: StockMovementType;
  quantity: number;
  quantityAfter: number;
  referenceType: string | null;
  referenceId: string | null;
  reason: string | null;
  createdAt: string;
  product: { id: string; name: string; sku: string | null; unit: string };
}

export interface InventorySummary {
  totalProducts: number;
  totalUnits: number;
  inventoryValue: Money;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface AdjustmentResult {
  productId: string;
  productName: string;
  previousQuantity: number;
  countedQuantity: number;
  difference: number;
  movementId: string;
  movementType: StockMovementType;
  quantityAfter: number;
}

// ── Purchases ─────────────────────────────────────────────────────────────────

export interface PurchaseLineItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productUnit: string;
  quantity: number;
  unitCost: Money;
  lineTotal: Money;
}

export interface PurchaseReturnSummary {
  id: string;
  purchaseId: string | null;
  supplier: { id: string; name: string } | null;
  returnDate: string;
  totalAmount: Money;
  reason: string;
  createdAt: string;
  itemCount: number;
  totalUnits: number;
}

export interface PurchaseListItem {
  id: string;
  supplier: { id: string; name: string } | null;
  purchaseDate: string;
  totalAmount: Money;
  notes: string | null;
  createdAt: string;
  lineCount: number;
  totalUnits: number;
  returnedAmount: Money;
}

export interface PurchaseDetail extends PurchaseListItem {
  items: PurchaseLineItem[];
  returns: PurchaseReturnSummary[];
}

export interface PurchaseReturnDetail extends PurchaseReturnSummary {
  items: Array<PurchaseLineItem>;
}

export interface PurchaseCreationResult {
  purchase: PurchaseDetail;
  costUpdates: Array<{
    productId: string;
    productName: string;
    previousCost: Money;
    newCost: Money;
    quantityAdded: number;
  }>;
}

// ── Sales ─────────────────────────────────────────────────────────────────────

export interface SaleLineItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productUnit: string;
  quantity: number;
  unitPrice: Money;
  unitCostAtSale: Money;
  lineTotal: Money;
  cogsLineTotal: Money;
  grossProfit: Money;
}

export interface SaleReturnSummary {
  id: string;
  saleId: string | null;
  returnDate: string;
  totalAmount: Money;
  cogsAmount: Money;
  reason: string;
  createdAt: string;
  itemCount: number;
  totalUnits: number;
}

export interface SaleListItem {
  id: string;
  saleDate: string;
  totalAmount: Money;
  notes: string | null;
  createdAt: string;
  lineCount: number;
  totalUnits: number;
  returnedAmount: Money;
}

export interface SaleDetail extends SaleListItem {
  items: SaleLineItem[];
  returns: SaleReturnSummary[];
  totals: { revenue: Money; cogs: Money; grossProfit: Money };
  returnTotals: { revenue: Money; cogs: Money; grossProfit: Money };
}

export interface SaleReturnDetail extends SaleReturnSummary {
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productSku: string | null;
    productUnit: string;
    quantity: number;
    unitPrice: Money;
    unitCostAtSale: Money;
    lineTotal: Money;
    cogsLineTotal: Money;
  }>;
}

export interface SaleCreationResult {
  sale: SaleDetail;
  lines: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: Money;
    unitCostAtSale: Money;
    lineTotal: Money;
  }>;
}

// ── Expenses ──────────────────────────────────────────────────────────────────

export interface ExpenseCategory {
  id: string;
  name: string;
  isActive: boolean;
  expenseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  expenseCategory: { id: string; name: string } | null;
  amount: Money;
  description: string;
  expenseDate: string;
  createdAt: string;
  updatedAt: string;
}

// ── Reports ───────────────────────────────────────────────────────────────────

export interface DailySeriesPoint {
  date: string;
  sales: Money;
  purchases: Money;
  expenses: Money;
}

export interface ProfitReport {
  period: { from: string | null; to: string | null };
  grossSales: Money;
  salesReturns: Money;
  netSales: Money;
  cogs: Money;
  grossProfit: Money;
  expenses: Money;
  netProfit: Money;
  grossMarginPercent: string;
  netMarginPercent: string;
  saleCount: number;
  returnCount: number;
  unitsSold: number;
  hasSales: boolean;
}

export interface SalesReport {
  period: { from: string | null; to: string | null };
  saleCount: number;
  grossSales: Money;
  returnCount: number;
  salesReturns: Money;
  netSales: Money;
  unitsSold: number;
  unitsReturned: number;
  cogs: Money;
  grossProfit: Money;
  averageSaleValue: Money;
  daily: Array<{ date: string; sales: Money; returns: Money }>;
}

export interface PurchaseReport {
  period: { from: string | null; to: string | null };
  purchaseCount: number;
  totalPurchases: Money;
  unitsPurchased: number;
  returnCount: number;
  totalReturns: Money;
  netPurchases: Money;
  bySupplier: Array<{
    supplierId: string | null;
    supplierName: string;
    total: Money;
    purchaseCount: number;
  }>;
  byProduct: Array<{
    productId: string;
    name: string;
    sku: string | null;
    unit: string;
    unitsPurchased: number;
    total: Money;
  }>;
  daily: Array<{ date: string; purchases: Money }>;
}

export interface InventoryReport {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  totalUnits: number;
  inventoryValue: Money;
  retailValue: Money;
  potentialGrossProfit: Money;
  lowStockCount: number;
  outOfStockCount: number;
  lowStock: Array<{
    id: string;
    name: string;
    sku: string | null;
    stockQuantity: number;
    minimumStock: number;
    shortfall: number;
  }>;
  outOfStock: Array<{
    id: string;
    name: string;
    sku: string | null;
    stockQuantity: number;
    minimumStock: number;
  }>;
  movementsByType: Array<{ type: StockMovementType; count: number; units: number }>;
}

export interface ExpenseReport {
  period: { from: string | null; to: string | null };
  totalExpenses: Money;
  expenseCount: number;
  byCategory: Array<{
    categoryId: string;
    categoryName: string;
    total: Money;
    count: number;
  }>;
  daily: Array<{ date: string; expenses: Money }>;
}

export interface TopSellingProduct {
  productId: string;
  name: string;
  sku: string | null;
  unit: string;
  unitsSold: number;
  revenue: Money;
  cogs: Money;
  grossProfit: Money;
}

export interface DashboardReport {
  period: { from: string; to: string };
  chartPeriod: { from: string; to: string };
  cards: {
    sales: Money;
    purchases: Money;
    expenses: Money;
    cogs: Money;
    grossProfit: Money;
    netProfit: Money;
    saleCount: number;
  };
  inventory: {
    totalProducts: number;
    totalUnits: number;
    inventoryValue: Money;
    lowStockCount: number;
    outOfStockCount: number;
  };
  chart: DailySeriesPoint[];
  topProducts: TopSellingProduct[];
  lowStock: Array<{
    id: string;
    name: string;
    sku: string | null;
    stockQuantity: number;
    minimumStock: number;
    shortfall: number;
  }>;
  recentSales: Array<{
    id: string;
    saleDate: string;
    totalAmount: Money;
    lineCount: number;
    totalUnits: number;
  }>;
  recentPurchases: Array<{
    id: string;
    purchaseDate: string;
    totalAmount: Money;
    supplierName: string | null;
    totalUnits: number;
  }>;
  recentExpenses: Array<{
    id: string;
    expenseDate: string;
    amount: Money;
    description: string;
    categoryName: string | null;
  }>;
}
