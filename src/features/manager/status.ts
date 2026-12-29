import type { OrderStatus } from "@/types/orders";
import type { ManagerProductSort, ManagerProductStatus } from "@/types/manager";

export const PRODUCT_STATUS_LABELS: Record<ManagerProductStatus, string> = {
  all: "All statuses",
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  inactive: "Inactive (hidden)",
};

export const PRODUCT_SORT_LABELS: Record<ManagerProductSort, string> = {
  newest: "Newest first",
  name_asc: "Name (A–Z)",
  price_asc: "Price (low to high)",
  price_desc: "Price (high to low)",
  stock_asc: "Stock (low to high)",
  stock_desc: "Stock (high to low)",
};

/** Button copy for the next status a manager can apply to an order. */
export const NEXT_STATUS_ACTION_LABELS: Record<OrderStatus, string> = {
  pending: "Mark as pending",
  confirmed: "Confirm order",
  processing: "Start processing",
  ready_for_delivery: "Mark ready for delivery",
  out_for_delivery: "Mark out for delivery",
  delivered: "Mark as delivered",
  cancelled: "Cancel order",
};
