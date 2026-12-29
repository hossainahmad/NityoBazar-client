import type { CartSummary, ResolvedCartGroup } from "@/types/cart";
import type { PublicPayment } from "@/types/payments";

export type PaymentMethod = "cod" | "sslcommerz";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PAYMENT_STATUSES = [
  "unpaid",
  "paid",
  "failed",
  "refund_pending",
  "refunded",
] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

export type DeliveryAddressInput = {
  name: string;
  phone: string;
  address: string;
  city?: string;
  note?: string;
};

export type PublicOrderStore = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  address: string | null;
  phone: string | null;
};

export type PublicOrderItem = {
  productId: string;
  name: string;
  image: string | null;
  unit: string;
  regularPrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type PublicOrderStatusEvent = {
  status: OrderStatus;
  at: string;
  by: string | null;
  note: string | null;
};

export type PublicOrder = {
  id: string;
  orderNumber: string;
  checkoutGroup: string;
  store: PublicOrderStore | null;
  items: PublicOrderItem[];
  subtotal: number;
  discountTotal: number;
  deliveryCharge: number;
  total: number;
  deliveryAddress: DeliveryAddressInput;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  status: OrderStatus;
  statusHistory: PublicOrderStatusEvent[];
  cancelledBy: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CheckoutPreview = {
  groups: ResolvedCartGroup[];
  summary: CartSummary;
  deliveryAddress: DeliveryAddressInput;
  paymentMethod: PaymentMethod;
  paymentOptions: {
    cod: true;
    sslcommerz: boolean;
  };
};

export type CheckoutResponse = {
  preview: CheckoutPreview;
};

export type PlaceOrderResult = {
  orders: PublicOrder[];
  payment: PublicPayment;
  paymentUrl: string | null;
};

export type CustomerOrderGroup = {
  checkoutGroup: string;
  createdAt: string;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  total: number;
  itemCount: number;
  canCancel: boolean;
  orders: PublicOrder[];
  payment: PublicPayment | null;
};

export type CustomerOrderListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CustomerOrderListResponse = {
  groups: CustomerOrderGroup[];
};

export type CustomerOrderOverview = {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  recentOrders: PublicOrder[];
};

export type CustomerOrderOverviewResponse = {
  overview: CustomerOrderOverview;
};

export type CustomerOrderDetailResponse = {
  order: PublicOrder;
  payment: PublicPayment | null;
};

export type CancelOrderResponse = {
  orders: PublicOrder[];
  payment: PublicPayment | null;
};
