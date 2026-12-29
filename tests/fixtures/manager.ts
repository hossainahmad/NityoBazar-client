import type { SessionUser } from "@/types/auth";
import type {
  ManagerOrder,
  ManagerOrderCustomer,
  ManagerOverview,
  ManagerOverviewResult,
  ManagerProduct,
  ManagerStore,
} from "@/types/manager";
import { makeOrder, makeUser } from "./phase5";

/** Signed-in store manager session used by manager workspace tests. */
export function makeManagerUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return makeUser({
    id: "manager-1",
    name: "Karim Manager",
    email: "manager@example.com",
    role: "manager",
    provider: "local",
    phone: "+8801711000100",
    ...overrides,
  });
}

export function makeManagerStore(overrides: Partial<ManagerStore> = {}): ManagerStore {
  return {
    id: "store-1",
    name: "Shonali Bazar",
    slug: "shonali-bazar",
    description: "Fresh groceries and daily essentials from Dhanmondi.",
    logoUrl: null,
    coverUrl: null,
    address: "House 12, Road 5, Dhanmondi, Dhaka",
    phone: "+880 1711-000103",
    openingHours: "8:00 AM – 10:00 PM daily",
    isActive: true,
    createdAt: "2026-01-10T08:00:00.000Z",
    updatedAt: "2026-01-10T08:00:00.000Z",
    productCount: 12,
    activeProductCount: 10,
    lowStockCount: 2,
    outOfStockCount: 1,
    ...overrides,
  };
}

export function makeManagerProduct(overrides: Partial<ManagerProduct> = {}): ManagerProduct {
  const regularPrice = overrides.regularPrice ?? 6000;
  const discountedPrice =
    overrides.discountedPrice === undefined ? 5200 : overrides.discountedPrice;
  const effectivePrice =
    overrides.effectivePrice ??
    (discountedPrice !== null && discountedPrice < regularPrice ? discountedPrice : regularPrice);
  const stock = overrides.stock ?? 40;
  const lowStockThreshold = overrides.lowStockThreshold ?? 10;

  return {
    id: "product-1",
    name: "Fresh Tomatoes",
    slug: "fresh-tomatoes",
    description: "Farm-fresh red tomatoes harvested daily from local growers.",
    images: ["https://images.example.test/tomatoes.jpg"],
    unit: "1 kg",
    regularPrice,
    discountedPrice,
    effectivePrice,
    discountPercent:
      overrides.discountPercent ??
      (discountedPrice !== null && discountedPrice < regularPrice && regularPrice > 0
        ? Math.round(((regularPrice - discountedPrice) / regularPrice) * 100)
        : 0),
    stock,
    lowStockThreshold,
    inStock: overrides.inStock ?? stock > 0,
    lowStock: overrides.lowStock ?? (stock > 0 && stock <= lowStockThreshold),
    isActive: overrides.isActive ?? true,
    category: { id: "cat-1", name: "Vegetables", slug: "vegetables" },
    store: { id: "store-1", name: "Shonali Bazar", slug: "shonali-bazar" },
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
    ...overrides,
  };
}

export function makeManagerOrderCustomer(
  overrides: Partial<ManagerOrderCustomer> = {},
): ManagerOrderCustomer {
  return {
    id: "user-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    phone: "+8801711000000",
    ...overrides,
  };
}

/** Manager order = public order fixture + customer lookup block. */
export function makeManagerOrder(overrides: Partial<ManagerOrder> = {}): ManagerOrder {
  const { customer, ...orderOverrides } = overrides;
  return {
    ...makeOrder(orderOverrides),
    customer: customer ?? makeManagerOrderCustomer(),
  };
}

export function makeManagerOverview(overrides: Partial<ManagerOverview> = {}): ManagerOverview {
  return {
    totalProducts: 12,
    availableProducts: 8,
    lowStockProducts: 2,
    outOfStockProducts: 1,
    totalOrders: 5,
    pendingOrders: 2,
    completedOrders: 2,
    totalSales: 123400,
    recentOrders: [makeManagerOrder()],
    ...overrides,
  };
}

export function makeManagerOverviewResult(
  overrides: Partial<ManagerOverviewResult> = {},
): ManagerOverviewResult {
  return {
    overview: makeManagerOverview(),
    store: makeManagerStore(),
    ...overrides,
  };
}
