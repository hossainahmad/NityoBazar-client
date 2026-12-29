/**
 * Money is stored and transported as integer poisha (1 BDT = 100 poisha).
 * These helpers are the only place that converts poisha for display.
 */
const takaFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const takaDecimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBDT(poisha: number): string {
  if (!Number.isFinite(poisha)) return "৳0";

  const taka = poisha / 100;
  const formatted = Number.isInteger(taka)
    ? takaFormatter.format(taka)
    : takaDecimalFormatter.format(taka);

  return `৳${formatted}`;
}

/** Whole-number discount percentage for display badges. Returns 0 when there is no discount. */
export function getDiscountPercent(regularPrice: number, discountedPrice?: number | null): number {
  if (
    discountedPrice == null ||
    !Number.isFinite(regularPrice) ||
    !Number.isFinite(discountedPrice) ||
    regularPrice <= 0 ||
    discountedPrice >= regularPrice
  ) {
    return 0;
  }

  return Math.round(((regularPrice - discountedPrice) / regularPrice) * 100);
}

/** Formats an ISO date for order history and dashboards (e.g. "27 Dec 2026"). */
export function formatDate(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Formats a date with local time for order timelines and payment records. */
export function formatDateTime(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
