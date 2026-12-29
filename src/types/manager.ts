import { ORDER_STATUSES, type OrderStatus, type PublicOrder } from "@/types/orders";

/** Pagination metadata returned by manager list endpoints. */
export type ManagerPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** Store assigned to the signed-in manager (never chosen by the client). */
export type ManagerStore = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  address: string;
  phone: string;
  openingHours: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount: number;
  activeProductCount: number;
  lowStockCount: number;
  outOfStockCount: number;
};

/** Editable subset of the assigned store. */
export type ManagerStoreUpdateInput = {
  name?: string;
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  address?: string;
  phone?: string;
  openingHours?: string | null;
};

export type ManagerProductCategory = {
  id: string;
  name: string;
  slug: string;
};

export type ManagerProductStore = {
  id: string;
  name: string;
  slug: string;
};

/** Product shape returned by the manager product endpoints (prices in poisha). */
export type ManagerProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  images: string[];
  unit: string;
  regularPrice: number;
  discountedPrice: number | null;
  effectivePrice: number;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  inStock: boolean;
  lowStock: boolean;
  isActive: boolean;
  category: ManagerProductCategory;
  store: ManagerProductStore;
  createdAt: string;
  updatedAt: string;
};

export const MANAGER_PRODUCT_STATUSES = [
  "all",
  "in_stock",
  "low_stock",
  "out_of_stock",
  "inactive",
] as const;
export type ManagerProductStatus = (typeof MANAGER_PRODUCT_STATUSES)[number];

export const MANAGER_PRODUCT_SORTS = [
  "newest",
  "name_asc",
  "price_asc",
  "price_desc",
  "stock_asc",
  "stock_desc",
] as const;
export type ManagerProductSort = (typeof MANAGER_PRODUCT_SORTS)[number];

export type ManagerProductListParams = {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  status?: ManagerProductStatus;
  sort?: ManagerProductSort;
};

/** Create payload sent to `POST /api/manager/products` (prices in poisha). */
export type ManagerProductCreateInput = {
  name: string;
  category: string;
  description: string;
  unit: string;
  regularPrice: number;
  discountedPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  images: string[];
  isActive: boolean;
};

/** Update payload sent to `PATCH /api/manager/products/:id` (stock is inventory-only). */
export type ManagerProductUpdateInput = Partial<Omit<ManagerProductCreateInput, "stock">>;

export type ManagerInventoryUpdateInput = {
  stock: number;
  lowStockThreshold?: number;
};

export const MANAGER_ORDER_STATUS_FILTERS = ["all", ...ORDER_STATUSES] as const;
export type ManagerOrderStatusFilter = (typeof MANAGER_ORDER_STATUS_FILTERS)[number];

export type ManagerOrderListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: ManagerOrderStatusFilter;
};

export type ManagerOrderCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
};

/** Order returned by manager endpoints: public order fields plus customer lookup. */
export type ManagerOrder = PublicOrder & {
  customer: ManagerOrderCustomer;
};

export type ManagerOverview = {
  totalProducts: number;
  availableProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalSales: number;
  recentOrders: ManagerOrder[];
};

export type ManagerOverviewResult = {
  overview: ManagerOverview;
  store: ManagerStore;
};

/** Transitions accepted by `PATCH /api/manager/orders/:id/status` (mirrors the server). */
export const MANAGER_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_for_delivery"],
  ready_for_delivery: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};
