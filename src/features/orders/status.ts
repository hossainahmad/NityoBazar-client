import type {
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
} from "@/types/orders";
import type { PaymentStatus } from "@/types/payments";

export type BadgeTone =
  | "default"
  | "leaf"
  | "gold"
  | "outline"
  | "muted"
  | "success"
  | "warning"
  | "danger"
  | "solid";

export type StatusMeta = { label: string; variant: BadgeTone };

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: { label: "Pending", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "default" },
  processing: { label: "Processing", variant: "default" },
  ready_for_delivery: { label: "Ready for delivery", variant: "leaf" },
  out_for_delivery: { label: "Out for delivery", variant: "gold" },
  delivered: { label: "Delivered", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

export const ORDER_PAYMENT_STATUS_META: Record<OrderPaymentStatus, StatusMeta> = {
  unpaid: { label: "Unpaid", variant: "muted" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Payment failed", variant: "danger" },
  refund_pending: { label: "Refund pending", variant: "warning" },
  refunded: { label: "Refunded", variant: "default" },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  pending: { label: "Pending", variant: "warning" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "muted" },
  refunded: { label: "Refunded", variant: "default" },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  stripe: "Online payment (Stripe)",
};

export function getPaymentMethodLabel(method: string): string {
  return method === "cod" || method === "stripe" ? PAYMENT_METHOD_LABELS[method] : "Online payment";
}

export function getOrderStatusMeta(status: OrderStatus): StatusMeta {
  return ORDER_STATUS_META[status] ?? { label: status, variant: "default" };
}

export function getOrderPaymentStatusMeta(status: OrderPaymentStatus): StatusMeta {
  return ORDER_PAYMENT_STATUS_META[status] ?? { label: status, variant: "default" };
}

export function getPaymentStatusMeta(status: PaymentStatus): StatusMeta {
  return PAYMENT_STATUS_META[status] ?? { label: status, variant: "default" };
}
