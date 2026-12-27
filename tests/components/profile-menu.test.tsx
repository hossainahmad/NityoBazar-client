import { describe, expect, it } from "vitest";

import { getInitials } from "@/components/layout/profile-menu";

describe("getInitials", () => {
  it("uses first and last name initials", () => {
    expect(getInitials("Ayesha Rahman")).toBe("AR");
    expect(getInitials("Md. Abdul Karim")).toBe("MK");
  });

  it("uses up to two letters for single names", () => {
    expect(getInitials("Rahim")).toBe("RA");
    expect(getInitials("  nabila  ")).toBe("NA");
  });

  it("falls back to NB for blank names", () => {
    expect(getInitials("")).toBe("NB");
    expect(getInitials("   ")).toBe("NB");
  });
});
