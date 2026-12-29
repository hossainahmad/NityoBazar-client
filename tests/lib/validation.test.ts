import { describe, expect, it } from "vitest";

import {
  deliveryAddressSchema,
  emailSchema,
  optionalPhoneSchema,
  optionalPhotoUrlSchema,
  passwordSchema,
  phoneSchema,
  profileAddressSchema,
} from "@/lib/validation";

function firstIssue(result: { success: boolean; error?: { issues: Array<{ message: string }> } }) {
  expect(result.success).toBe(false);
  return result.error?.issues[0]?.message;
}

describe("emailSchema", () => {
  it("trims and lowercases valid emails", () => {
    expect(emailSchema.parse("  Ayesha@Example.COM ")).toBe("ayesha@example.com");
  });

  it("rejects blank and malformed emails", () => {
    expect(firstIssue(emailSchema.safeParse(""))).toBe("Email is required.");
    expect(firstIssue(emailSchema.safeParse("   "))).toBe("Email is required.");
    expect(firstIssue(emailSchema.safeParse("not-an-email"))).toBe("Enter a valid email address.");
    expect(firstIssue(emailSchema.safeParse(`${"a".repeat(250)}@example.com`))).toContain(
      "at most 254 characters",
    );
  });
});

describe("passwordSchema", () => {
  it("accepts passwords with mixed case and at least 6 characters", () => {
    expect(passwordSchema.parse("Secret1")).toBe("Secret1");
    expect(passwordSchema.parse("Abcdef")).toBe("Abcdef");
  });

  it("enforces length and case rules", () => {
    expect(firstIssue(passwordSchema.safeParse("Ab1"))).toContain("at least 6 characters");
    expect(firstIssue(passwordSchema.safeParse(`${"A".repeat(73)}a`))).toContain(
      "at most 72 characters",
    );
    expect(firstIssue(passwordSchema.safeParse("secret1"))).toContain("uppercase letter");
    expect(firstIssue(passwordSchema.safeParse("SECRET1"))).toContain("lowercase letter");
  });
});

describe("phoneSchema", () => {
  it("accepts trimmed Bangladeshi-style numbers", () => {
    expect(phoneSchema.parse(" +880 1711-000000 ")).toBe("+880 1711-000000");
    expect(phoneSchema.parse("01711000000")).toBe("01711000000");
  });

  it("rejects short or malformed numbers", () => {
    expect(firstIssue(phoneSchema.safeParse("123"))).toBe("Enter a valid phone number.");
    expect(firstIssue(phoneSchema.safeParse("phone-number"))).toBe("Enter a valid phone number.");
    expect(firstIssue(phoneSchema.safeParse("+88017110000000000000"))).toBe(
      "Phone number must be at most 20 characters.",
    );
  });
});

describe("optionalPhoneSchema", () => {
  it("allows blank values to clear a saved phone", () => {
    expect(optionalPhoneSchema.parse("")).toBe("");
    expect(optionalPhoneSchema.parse("   ")).toBe("");
  });

  it("validates non-blank values like phoneSchema", () => {
    expect(optionalPhoneSchema.parse(" 01711000000 ")).toBe("01711000000");
    expect(firstIssue(optionalPhoneSchema.safeParse("abc"))).toBe("Enter a valid phone number.");
  });
});

describe("optionalPhotoUrlSchema", () => {
  it("allows blank values and http(s) URLs", () => {
    expect(optionalPhotoUrlSchema.parse("")).toBe("");
    expect(optionalPhotoUrlSchema.parse(" https://cdn.example.com/a.jpg ")).toBe(
      "https://cdn.example.com/a.jpg",
    );
    expect(optionalPhotoUrlSchema.parse("http://cdn.example.com/a.jpg")).toBe(
      "http://cdn.example.com/a.jpg",
    );
  });

  it("rejects non-http protocols and malformed URLs", () => {
    expect(firstIssue(optionalPhotoUrlSchema.safeParse("javascript:alert(1)"))).toBe(
      "Enter a valid http(s) photo URL.",
    );
    expect(firstIssue(optionalPhotoUrlSchema.safeParse("ftp://example.com/a.jpg"))).toBe(
      "Enter a valid http(s) photo URL.",
    );
    expect(firstIssue(optionalPhotoUrlSchema.safeParse("not a url"))).toBe(
      "Enter a valid http(s) photo URL.",
    );
  });
});

describe("deliveryAddressSchema", () => {
  const valid = {
    name: "Ayesha Rahman",
    phone: "+8801711000000",
    address: "House 12, Road 5, Dhanmondi",
    city: "Dhaka",
    note: "Call before arriving",
  };

  it("accepts a valid delivery address", () => {
    expect(deliveryAddressSchema.parse(valid)).toEqual(valid);
  });

  it("validates name, phone and address lengths", () => {
    const shortName = deliveryAddressSchema.safeParse({ ...valid, name: "A" });
    expect(firstIssue(shortName)).toContain("at least 2 characters");

    const badPhone = deliveryAddressSchema.safeParse({ ...valid, phone: "abc" });
    expect(firstIssue(badPhone)).toBe("Enter a valid contact number.");

    const shortAddress = deliveryAddressSchema.safeParse({ ...valid, address: "abc" });
    expect(firstIssue(shortAddress)).toContain("at least 5 characters");

    const longAddress = deliveryAddressSchema.safeParse({ ...valid, address: "a".repeat(301) });
    expect(firstIssue(longAddress)).toContain("at most 300 characters");
  });
});

describe("profileAddressSchema", () => {
  const valid = {
    label: "Home",
    recipient: "Ayesha Rahman",
    phone: "+8801711000000",
    address: "House 12, Road 5, Dhanmondi",
    area: "Dhanmondi",
    city: "Dhaka",
    postcode: "1205",
    isDefault: true,
  };

  it("accepts a complete saved address", () => {
    expect(profileAddressSchema.parse(valid)).toEqual(valid);
  });

  it("requires label, recipient, phone, address and city", () => {
    expect(firstIssue(profileAddressSchema.safeParse({ ...valid, label: "" }))).toBe(
      "Label is required.",
    );
    expect(firstIssue(profileAddressSchema.safeParse({ ...valid, city: "" }))).toBe(
      "City is required.",
    );
    expect(firstIssue(profileAddressSchema.safeParse({ ...valid, recipient: "A" }))).toContain(
      "at least 2 characters",
    );
    expect(firstIssue(profileAddressSchema.safeParse({ ...valid, phone: "12" }))).toBe(
      "Enter a valid phone number.",
    );
    expect(firstIssue(profileAddressSchema.safeParse({ ...valid, address: "abc" }))).toContain(
      "at least 5 characters",
    );
  });
});
