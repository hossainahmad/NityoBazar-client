import { Badge } from "@/components/ui/badge";
import {
  getOrderPaymentStatusMeta,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from "@/features/orders/status";
import type { OrderPaymentStatus, OrderStatus } from "@/types/orders";
import type { PaymentStatus } from "@/types/payments";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = getOrderStatusMeta(status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function OrderPaymentStatusBadge({ status }: { status: OrderPaymentStatus }) {
  const meta = getOrderPaymentStatusMeta(status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = getPaymentStatusMeta(status);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
