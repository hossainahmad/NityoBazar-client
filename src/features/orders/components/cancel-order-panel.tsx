"use client";

import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCancelOrder } from "@/features/orders/use-orders";
import { apiErrorMessage } from "@/lib/auth-errors";

type CancelOrderPanelProps = {
  orderId: string;
  orderNumber: string;
  scopeNote?: string;
  onClose: () => void;
  onCancelled?: () => void;
};

/**
 * Inline confirmation for cancelling a pending customer order. The server
 * cancels every order in the same checkout group and restores stock once.
 */
export function CancelOrderPanel({
  orderId,
  orderNumber,
  scopeNote,
  onClose,
  onCancelled,
}: CancelOrderPanelProps) {
  const cancelOrder = useCancelOrder();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fieldId = `cancel-reason-${orderId}`;

  async function handleConfirm() {
    setError(null);
    try {
      await cancelOrder.mutateAsync({ orderId, reason: reason.trim() || undefined });
      toast.success(`Order ${orderNumber} cancelled.`);
      onCancelled?.();
      onClose();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  }

  return (
    <div
      role="group"
      aria-label={`Cancel order ${orderNumber}`}
      className="rounded-2xl border border-danger/25 bg-danger-soft/45 p-4 sm:p-5"
    >
      <div className="flex items-start gap-2.5">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold text-forest">Cancel order {orderNumber}?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            This can&apos;t be undone. Reserved stock is released. Any pending online payment is
            cancelled, and a paid online payment is marked for refund review.
          </p>
          {scopeNote ? (
            <p className="mt-1 text-xs leading-relaxed text-muted">{scopeNote}</p>
          ) : null}
        </div>
      </div>

      {error ? (
        <FormAlert tone="error" className="mt-3">
          {error}
        </FormAlert>
      ) : null}

      <div className="mt-4 space-y-1.5">
        <Label htmlFor={fieldId} className="text-xs font-semibold text-forest">
          Reason for cancellation <span className="font-normal text-muted">(optional)</span>
        </Label>
        <Textarea
          id={fieldId}
          value={reason}
          maxLength={300}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Let the store know why you're cancelling"
          disabled={cancelOrder.isPending}
          className="min-h-20 bg-paper"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          loading={cancelOrder.isPending}
          onClick={() => void handleConfirm()}
        >
          Yes, cancel order
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={cancelOrder.isPending}
          onClick={onClose}
        >
          Keep order
        </Button>
      </div>
    </div>
  );
}
