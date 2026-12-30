import type { AuthProviderName, UserRole, UserStatus } from "@/types/auth";
import type { OrderPaymentStatus, OrderStatus, PaymentMethod } from "@/types/orders";

export const ADMIN_MANAGER_STATUS_FILTERS = ["all", "pending", "active", "inactive"] as const;
export type AdminManagerStatusFilter = (typeof ADMIN_MANAGER_STATUS_FILTERS)[number];

export type AdminManagerListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminManagerStatusFilter;
};

export const ADMIN_STORE_STATUS_FILTERS = ["all", "active", "inactive"] as const;
export type AdminStoreStatusFilter = (typeof ADMIN_STORE_STATUS_FILTERS)[number];

export type AdminStoreListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminStoreStatusFilter;
};

export const ADMIN_TRANSACTION_STATUSES = [
  "initiated",
  "success",
  "failed",
  "cancelled",
  "refunded",
] as const;
export type AdminTransactionStatus = (typeof ADMIN_TRANSACTION_STATUSES)[number];

export const ADMIN_TRANSACTION_STATUS_FILTERS = ["all", ...ADMIN_TRANSACTION_STATUSES] as const;
export type AdminTransactionStatusFilter = (typeof ADMIN_TRANSACTION_STATUS_FILTERS)[number];

export const ADMIN_TRANSACTION_METHOD_FILTERS = ["all", "cod", "sslcommerz"] as const;
export type AdminTransactionMethodFilter = (typeof ADMIN_TRANSACTION_METHOD_FILTERS)[number];

export type AdminTransactionListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminTransactionStatusFilter;
  method?: AdminTransactionMethodFilter;
};

export type AdminPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** Manager account shape returned by `GET /api/admin/managers`. */
export type AdminManager = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  provider: AuthProviderName;
  photoUrl: string | null;
  phone: string | null;
  createdAt: string;
};

/** Platform-wide counters returned by `GET /api/admin/overview`. */
export type AdminRecentOrder = {
  id: string;
  orderNumber: string;
  storeName: string | null;
  customerName: string;
  total: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt: string;
};

export type AdminOverview = {
  totalCustomers: number;
  activeCustomers: number;
  pendingManagers: number;
  activeManagers: number;
  totalManagers: number;
  totalStores: number;
  activeStores: number;
  totalCategories: number;
  activeCategories: number;
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  totalTransactions: number;
  successfulTransactions: number;
  recentOrders: AdminRecentOrder[];
};

/** Aggregated analytics returned by `GET /api/admin/analytics`. */
export type AdminAnalytics = {
  range: { days: number; from: string; to: string };
  salesByDay: Array<{
    date: string;
    revenue: number;
    orders: number;
    deliveredOrders: number;
  }>;
  ordersByStatus: Array<{ status: OrderStatus; count: number }>;
  revenueByStore: Array<{
    storeId: string;
    name: string;
    slug: string;
    revenue: number;
    orders: number;
  }>;
  topProducts: Array<{
    productId: string;
    name: string;
    quantity: number;
    revenue: number;
  }>;
};

export type AdminStoreManager = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
};

/** Store row returned by the admin store endpoints. */
export type AdminStore = {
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
  manager: AdminStoreManager | null;
  productCount: number;
  activeProductCount: number;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminStoreInput = {
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  address: string;
  phone: string;
  openingHours?: string | null;
  isActive?: boolean;
  managerId?: string | null;
};

/** Category row returned by the admin category endpoints. */
export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  icon: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminCategoryInput = {
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  icon?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};

/** Payment ledger row returned by `GET /api/admin/transactions`. */
export type AdminTransaction = {
  id: string;
  transactionId: string;
  paymentNumber: string | null;
  checkoutGroup: string;
  orderNumbers: string[];
  customer: { id: string; name: string; email: string };
  amount: number;
  method: PaymentMethod;
  status: AdminTransactionStatus;
  providerStatus: string | null;
  occurredAt: string;
  createdAt: string;
};
