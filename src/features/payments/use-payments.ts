"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchPaymentStatus, retryPaymentRequest } from "@/features/payments/payment-api";
import { queryKeys } from "@/lib/query-keys";

/** Polls the authoritative payment status while the gateway confirmation is pending. */
export function usePaymentStatus(paymentNumber: string | null) {
  return useQuery({
    queryKey: queryKeys.paymentStatus(paymentNumber ?? ""),
    queryFn: ({ signal }) => fetchPaymentStatus(paymentNumber ?? "", signal),
    enabled: Boolean(paymentNumber),
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.payment.status;
      return status === "pending" ? 3000 : false;
    },
    refetchIntervalInBackground: false,
  });
}

export function useRetryPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (paymentNumber: string) => retryPaymentRequest(paymentNumber),
    onSuccess: (result, paymentNumber) => {
      queryClient.setQueryData(queryKeys.paymentStatus(paymentNumber), (previous) => {
        if (!previous || typeof previous !== "object") return previous;
        return { ...(previous as object), payment: result.payment };
      });
    },
  });
}
