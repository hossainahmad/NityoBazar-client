import { describe, expect, it } from "vitest";

import { formatBDT, formatDate, formatDateTime, getDiscountPercent } from "@/lib/format";

describe("formatBDT", () => {
  it("formats whole taka amounts without decimals", () => {
    expect(formatBDT(0)).toBe("৳0");
    expect(formatBDT(6000)).toBe("৳60");
    expect(formatBDT(150000)).toBe("৳1,500");
    expect(formatBDT(100000000)).toBe("৳1,000,000");
  });

  it("keeps two decimals when poisha are not a whole taka", () => {
    expect(formatBDT(8550)).toBe("৳85.50");
    expect(formatBDT(123456)).toBe("৳1,234.56");
    expect(formatBDT(1)).toBe("৳0.01");
  });

  it("guards against non-finite values", () => {
    expect(formatBDT(Number.NaN)).toBe("৳0");
    expect(formatBDT(Number.POSITIVE_INFINITY)).toBe("৳0");
  });
});

describe("getDiscountPercent", () => {
  it("returns a rounded whole-number percentage for real discounts", () => {
    expect(getDiscountPercent(10000, 8000)).toBe(20);
    expect(getDiscountPercent(99900, 50000)).toBe(50);
    expect(getDiscountPercent(1000, 665)).toBe(34);
  });

  it("returns 0 when there is no valid discount", () => {
    expect(getDiscountPercent(10000)).toBe(0);
    expect(getDiscountPercent(10000, null)).toBe(0);
    expect(getDiscountPercent(10000, 10000)).toBe(0);
    expect(getDiscountPercent(10000, 12000)).toBe(0);
    expect(getDiscountPercent(0, 500)).toBe(0);
    expect(getDiscountPercent(-1000, 500)).toBe(0);
    expect(getDiscountPercent(1000, Number.NaN)).toBe(0);
  });
});

describe("formatDate", () => {
  it("formats ISO strings, timestamps and Date objects", () => {
    expect(formatDate("2026-12-27T12:00:00")).toBe("27 Dec 2026");
    expect(formatDate(new Date(2026, 0, 5, 12))).toBe("5 Jan 2026");
    expect(formatDate(new Date(2026, 5, 1, 12).getTime())).toBe("1 Jun 2026");
  });

  it("returns an em dash for invalid dates", () => {
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatDate(Number.NaN)).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("formats dates with a 24-hour time component", () => {
    expect(formatDateTime(new Date(2026, 11, 27, 15, 5))).toBe("27 Dec 2026, 15:05");
    expect(formatDateTime(new Date(2026, 0, 5, 9, 0))).toBe("5 Jan 2026, 09:00");
    expect(formatDateTime("2026-12-27T12:00:00")).toMatch(/^27 Dec 2026, \d{2}:\d{2}$/);
  });

  it("returns an em dash for invalid dates", () => {
    expect(formatDateTime("not-a-date")).toBe("—");
    expect(formatDateTime(Number.NaN)).toBe("—");
  });
});
