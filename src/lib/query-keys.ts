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
};
