import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CancelOrderPanel } from "@/features/orders/components/cancel-order-panel";
import { makeOrder, makePayment } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CancelOrderPanel", () => {
  it("renders the confirmation, scope note and optional reason field", () => {
    renderWithProviders(
      <CancelOrderPanel
        orderId="order-1"
        orderNumber="NB-1"
        scopeNote="Cancelling this order cancels the whole checkout."
        onClose={vi.fn()}
      />,
    );

    const group = screen.getByRole("group", { name: "Cancel order NB-1" });
    expect(group).toHaveTextContent("Cancel order NB-1?");
    expect(group).toHaveTextContent("This can't be undone. Reserved stock is released.");
    expect(group).toHaveTextContent("Cancelling this order cancels the whole checkout.");
    expect(screen.getByLabelText(/Reason for cancellation/)).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Let the store know why you're cancelling"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, cancel order" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Keep order" })).toBeEnabled();
  });

  it("confirms with an empty body when the reason is blank and notifies callers", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCancelled = vi.fn();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders/order-1/cancel" && init.method === "POST") {
        return okEnvelope({
          orders: [makeOrder({ status: "cancelled" })],
          payment: makePayment(),
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(
      <CancelOrderPanel
        orderId="order-1"
        orderNumber="NB-1"
        onClose={onClose}
        onCancelled={onCancelled}
      />,
    );

    await user.type(screen.getByLabelText(/Reason for cancellation/), "   ");
    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Order NB-1 cancelled.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({});
    expect(onCancelled).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("sends the trimmed reason", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() =>
      okEnvelope({ orders: [makeOrder({ status: "cancelled" })], payment: null }),
    );
    renderWithProviders(
      <CancelOrderPanel orderId="order/1" orderNumber="NB-1" onClose={vi.fn()} />,
    );

    await user.type(screen.getByLabelText(/Reason for cancellation/), "  Found it cheaper  ");
    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Order NB-1 cancelled.");
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/orders/order%2F1/cancel");
    expect(requestBody(init)).toEqual({ reason: "Found it cheaper" });
  });

  it("closes without calling the API when Keep order is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(
      <CancelOrderPanel orderId="order-1" orderNumber="NB-1" onClose={onClose} />,
    );

    await user.click(screen.getByRole("button", { name: "Keep order" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows a mapped error and keeps the panel open when cancellation fails", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCancelled = vi.fn();
    stubFetch(() => errorEnvelope(409, "ORDER_NOT_CANCELLABLE", "Already processing."));
    renderWithProviders(
      <CancelOrderPanel
        orderId="order-1"
        orderNumber="NB-1"
        onClose={onClose}
        onCancelled={onCancelled}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This order can no longer be cancelled because it is already being processed or completed.",
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(onCancelled).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("disables actions while the cancellation request is in flight", async () => {
    const user = userEvent.setup();
    let resolveRequest!: (response: FakeResponse) => void;
    const pending = new Promise<FakeResponse>((resolve) => {
      resolveRequest = resolve;
    });
    stubFetch(() => pending);
    renderWithProviders(
      <CancelOrderPanel orderId="order-1" orderNumber="NB-1" onClose={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Keep order" })).toBeDisabled();
    });
    expect(screen.getByLabelText(/Reason for cancellation/)).toBeDisabled();

    resolveRequest(
      okEnvelope({ orders: [makeOrder({ status: "cancelled" })], payment: null }),
    );
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Order NB-1 cancelled.");
    });
  });
});
