import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminCategoriesView } from "@/features/admin/components/admin-categories-view";
import type { AdminCategory } from "@/types/admin";
import {
  makeAdminCategory,
  makeAdminUser,
} from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/categories",
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminCategoriesView", () => {
  it("shows a loading skeleton while categories load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminCategoriesView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading administrator workspace"]')).not.toBeNull();
  });

  it("renders categories with slug, icon, sort order, description and product counts", async () => {
    const active = makeAdminCategory();
    const inactive = makeAdminCategory({
      id: "cat-2",
      name: "Seasonal Fruits",
      slug: "seasonal-fruits",
      description: null,
      icon: null,
      isActive: false,
      sortOrder: 4,
      productCount: 1,
    });
    stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        return okEnvelope({ categories: [active, inactive] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminCategoriesView />, { user: admin });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Categories" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 2, name: "Product categories" }),
    ).toBeInTheDocument();

    const section = screen.getByRole("region", { name: "Product categories" });
    expect(within(section).getByRole("status")).toHaveTextContent("2 categories found");
    expect(within(section).getByText("Fresh Vegetables")).toBeInTheDocument();
    expect(
      within(section).getByText("/fresh-vegetables · icon: carrot · sort order 1"),
    ).toBeInTheDocument();
    expect(
      within(section).getByText("Seasonal vegetables from local farms."),
    ).toBeInTheDocument();
    expect(within(section).getByText("5 products")).toBeInTheDocument();
    expect(within(section).getByText("1 product")).toBeInTheDocument();
    expect(within(section).getByText("Inactive")).toBeInTheDocument();
  });

  it("creates a category with validation and a normalised payload", async () => {
    const user = userEvent.setup();
    let categories: AdminCategory[] = [];
    const created = makeAdminCategory({
      id: "cat-new",
      name: "Seasonal Fruits",
      slug: "seasonal-fruits",
      description: null,
      imageUrl: null,
      icon: "apple",
      sortOrder: 3,
    });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        return okEnvelope({ categories });
      }
      if (url === "/api/admin/categories" && init.method === "POST") {
        categories = [created];
        return okEnvelope({ category: created }, { status: 201 });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminCategoriesView />, { user: admin });

    expect(await screen.findByText("No categories yet.")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "New category" })[0]!);
    await user.click(screen.getByRole("button", { name: "Create category" }));
    expect(
      await screen.findByText("Category name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Slug must be at least 2 characters."),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Category name"), "Seasonal Fruits");
    await user.type(screen.getByLabelText("Slug"), "Seasonal-Fruits");
    await user.type(screen.getByLabelText(/Icon key/), "apple");
    await user.clear(screen.getByLabelText("Sort order"));
    await user.type(screen.getByLabelText("Sort order"), "3");
    await user.click(screen.getByRole("button", { name: "Create category" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Seasonal Fruits created.");
    });
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/admin/categories" && (init as RequestInit).method === "POST",
    );
    expect(requestBody((postCall?.[1] ?? {}) as RequestInit)).toEqual({
      name: "Seasonal Fruits",
      slug: "seasonal-fruits",
      description: null,
      imageUrl: null,
      icon: "apple",
      sortOrder: 3,
      isActive: true,
    });
    expect(await screen.findByText("Seasonal Fruits")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Create a category" }),
    ).not.toBeInTheDocument();
  });

  it("edits a category and updates its fields", async () => {
    const user = userEvent.setup();
    const category = makeAdminCategory();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        return okEnvelope({ categories: [category] });
      }
      if (url === "/api/admin/categories/cat-1" && init.method === "PATCH") {
        return okEnvelope({ category: { ...category, name: "Vegetables" } });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminCategoriesView />, { user: admin });

    await user.click(
      await screen.findByRole("button", { name: "Edit Fresh Vegetables" }),
    );
    expect(screen.getByRole("heading", { name: "Fresh Vegetables" })).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Category name");
    expect(nameInput).toHaveValue("Fresh Vegetables");
    expect(screen.getByLabelText(/Icon key/)).toHaveValue("carrot");

    await user.clear(nameInput);
    await user.type(nameInput, "Vegetables");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Vegetables updated.");
    });
    const patchCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        url === "/api/admin/categories/cat-1" && (init as RequestInit).method === "PATCH",
    );
    expect(requestBody((patchCall?.[1] ?? {}) as RequestInit)).toEqual({
      name: "Vegetables",
      slug: "fresh-vegetables",
      description: "Seasonal vegetables from local farms.",
      imageUrl: null,
      icon: "carrot",
      sortOrder: 1,
      isActive: true,
    });
  });

  it("surfaces the product conflict when deleting a category and supports deleting an empty one", async () => {
    const user = userEvent.setup();
    let categories: AdminCategory[] = [
      makeAdminCategory(),
      makeAdminCategory({
        id: "cat-2",
        name: "Empty Category",
        slug: "empty-category",
        productCount: 0,
      }),
    ];
    stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        return okEnvelope({ categories });
      }
      if (url === "/api/admin/categories/cat-1" && init.method === "DELETE") {
        return errorEnvelope(409, "CATEGORY_HAS_PRODUCTS", "Category still has products.");
      }
      if (url === "/api/admin/categories/cat-2" && init.method === "DELETE") {
        categories = categories.filter((category) => category.id !== "cat-2");
        return okEnvelope({ deleted: true, categoryId: "cat-2" });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminCategoriesView />, { user: admin });

    await user.click(
      await screen.findByRole("button", { name: "Delete Fresh Vegetables" }),
    );
    const conflictConfirm = screen.getByRole("group", {
      name: "Confirm deletion for Fresh Vegetables",
    });
    await user.click(within(conflictConfirm).getByRole("button", { name: "Confirm delete" }));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "This category still has products. Move or remove them before deleting the category.",
      );
    });
    expect(screen.getByRole("button", { name: "Edit Fresh Vegetables" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Empty Category" }));
    const emptyConfirm = screen.getByRole("group", {
      name: "Confirm deletion for Empty Category",
    });
    await user.click(within(emptyConfirm).getByRole("button", { name: "Confirm delete" }));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Empty Category deleted.");
    });
    await waitFor(() => {
      expect(screen.queryByText("Empty Category")).not.toBeInTheDocument();
    });
  });

  it("shows a retryable load error", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Category database is down.");
        }
        return okEnvelope({ categories: [makeAdminCategory()] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminCategoriesView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load categories." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Category database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Fresh Vegetables")).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
