import type { AdminManagerListParams } from "@/types/admin";
import type { ManagerOrderListParams, ManagerProductListParams } from "@/types/manager";

/**
 * TanStack Query keys. Prefixes are intentionally stable so sign-out and
 * mutations can invalidate whole feature trees with a single key.
 */
export const queryKeys = {
  auth: ["auth"] as const,
  cart: ["cart"] as const,
  profile: ["profile"] as const,
  orders: ["orders"] as const,
  ordersOverview: ["orders", "overview"] as const,
  ordersList: (page: number, limit: number) => ["orders", "list", page, limit] as const,
  orderDetail: (id: string) => ["orders", "detail", id] as const,
  checkout: ["checkout"] as const,
  checkoutPreview: (
    addressKey: string,
    paymentMethod: string,
  ) => ["checkout", "preview", addressKey, paymentMethod] as const,
  payments: ["payments"] as const,
  paymentStatus: (paymentNumber: string) => ["payments", "status", paymentNumber] as const,
  // Store manager workspace (Phase 6)
  categories: ["categories"] as const,
  manager: ["manager"] as const,
  managerOverview: ["manager", "overview"] as const,
  managerStore: ["manager", "store"] as const,
  managerProductsRoot: ["manager", "products"] as const,
  managerProductList: (params: ManagerProductListParams) =>
    ["manager", "products", "list", params] as const,
  managerProductDetail: (id: string) => ["manager", "products", "detail", id] as const,
  managerOrdersRoot: ["manager", "orders"] as const,
  managerOrderList: (params: ManagerOrderListParams) =>
    ["manager", "orders", "list", params] as const,
  managerOrderDetail: (id: string) => ["manager", "orders", "detail", id] as const,
  // Admin workspace
  adminManagersRoot: ["admin", "managers"] as const,
  adminManagerList: (params: AdminManagerListParams) =>
    ["admin", "managers", "list", params] as const,
};
