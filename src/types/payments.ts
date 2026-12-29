import type { PaymentMethod, PublicOrder } from "@/types/orders";

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type PublicPayment = {
  id: string;
  paymentNumber: string;
  checkoutGroup: string;
  method: PaymentMethod;
  provider: string;
  amount: number;
  status: PaymentStatus;
  providerRef: string | null;
  validationId: string | null;
  paidAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaymentStatusResponse = {
  payment: PublicPayment;
  orders: PublicOrder[];
};

export type RetryPaymentResponse = {
  payment: PublicPayment;
  paymentUrl: string;
};
