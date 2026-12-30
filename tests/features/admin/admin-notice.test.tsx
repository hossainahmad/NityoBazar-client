import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AdminOnlyNotice } from "@/features/admin/components/admin-only-notice";
import { makeManagerUser } from "../../fixtures/manager";
import { makeUser } from "../../fixtures/phase5";

describe("AdminOnlyNotice", () => {
  it("explains the admin-only restriction to signed-in customers", () => {
    render(<AdminOnlyNotice user={makeUser()} />);

    expect(
      screen.getByRole("heading", {
        name: "This workspace is for NityoBazar administrators.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Administrators only")).toBeInTheDocument();
    expect(
      screen.getByText(/You're signed in as a customer \(ayesha@example\.com\)/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: "Manage your profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
  });

  it("sends managers back to their manager workspace", () => {
    render(<AdminOnlyNotice user={makeManagerUser()} />);

    expect(
      screen.getByText(/You're signed in as a store manager \(manager@example\.com\)/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/manager",
    );
  });
});
