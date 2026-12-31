import { describe, expect, it } from "vitest";

import {
  getOrderPaymentStatusMeta,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  ORDER_PAYMENT_STATUS_META,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from "@/features/orders/status";
import type { OrderPaymentStatus, OrderStatus } from "@/types/orders";
import type { PaymentStatus } from "@/types/payments";

describe("order status metadata", () => {
  it("maps every order status to a label and badge tone", () => {
    const expected: Record<OrderStatus, string> = {
      pending: "Pending",
      confirmed: "Confirmed",
      processing: "Processing",
      ready_for_delivery: "Ready for delivery",
      out_for_delivery: "Out for delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };
    for (const [status, label] of Object.entries(expected)) {
      expect(ORDER_STATUS_META[status as OrderStatus].label).toBe(label);
      expect(getOrderStatusMeta(status as OrderStatus).label).toBe(label);
    }
    expect(ORDER_STATUS_META.pending.variant).toBe("warning");
    expect(ORDER_STATUS_META.delivered.variant).toBe("success");
    expect(ORDER_STATUS_META.cancelled.variant).toBe("danger");
  });

  it("falls back gracefully for unknown statuses", () => {
    expect(getOrderStatusMeta("mystery" as OrderStatus)).toEqual({
      label: "mystery",
      variant: "default",
    });
    expect(getOrderPaymentStatusMeta("mystery" as OrderPaymentStatus)).toEqual({
      label: "mystery",
      variant: "default",
    });
    expect(getPaymentStatusMeta("mystery" as PaymentStatus)).toEqual({
      label: "mystery",
      variant: "default",
    });
  });

  it("maps every order payment status", () => {
    const expected: Record<OrderPaymentStatus, string> = {
      unpaid: "Unpaid",
      paid: "Paid",
      failed: "Payment failed",
      refund_pending: "Refund pending",
      refunded: "Refunded",
    };
    for (const [status, label] of Object.entries(expected)) {
      expect(ORDER_PAYMENT_STATUS_META[status as OrderPaymentStatus].label).toBe(label);
      expect(getOrderPaymentStatusMeta(status as OrderPaymentStatus).label).toBe(label);
    }
    expect(ORDER_PAYMENT_STATUS_META.failed.variant).toBe("danger");
    expect(ORDER_PAYMENT_STATUS_META.refund_pending.variant).toBe("warning");
  });

  it("maps every payment status", () => {
    const expected: Record<PaymentStatus, string> = {
      pending: "Pending",
      paid: "Paid",
      failed: "Failed",
      cancelled: "Cancelled",
      refunded: "Refunded",
    };
    for (const [status, label] of Object.entries(expected)) {
      expect(PAYMENT_STATUS_META[status as PaymentStatus].label).toBe(label);
      expect(getPaymentStatusMeta(status as PaymentStatus).label).toBe(label);
    }
    expect(PAYMENT_STATUS_META.paid.variant).toBe("success");
    expect(PAYMENT_STATUS_META.failed.variant).toBe("danger");
  });

  it("labels payment methods", () => {
    expect(PAYMENT_METHOD_LABELS).toEqual({
      cod: "Cash on delivery",
      stripe: "Online payment (Stripe)",
    });
    expect(getPaymentMethodLabel("retired-provider")).toBe("Online payment");
  });
});
