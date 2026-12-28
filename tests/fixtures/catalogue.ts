import type { CategorySummary, ProductSummary, StoreSummary } from "@/lib/catalogue";

export function makeProduct(overrides: Partial<ProductSummary> = {}): ProductSummary {
  return {
    id: "product-1",
    name: "Fresh Tomatoes",
    slug: "fresh-tomatoes",
    description: "Firm, ripe deshi tomatoes with a bright tang.",
    images: ["https://images.example.test/tomatoes-1.jpg"],
    unit: "1 kg",
    regularPrice: 6000,
    discountedPrice: 5200,
    effectivePrice: 5200,
    discountPercent: 13,
    stock: 40,
    inStock: true,
    lowStock: false,
    category: { id: "cat-1", name: "Fresh Vegetables", slug: "fresh-vegetables" },
    store: { id: "store-1", name: "Shonali Bazar", slug: "shonali-bazar" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeStore(overrides: Partial<StoreSummary> = {}): StoreSummary {
  return {
    id: "store-1",
    name: "Shonali Bazar",
    slug: "shonali-bazar",
    description: "A trusted neighbourhood grocer in Dhanmondi.",
    logoUrl: null,
    coverUrl: "https://images.example.test/store-cover.jpg",
    address: "House 12, Road 5, Dhanmondi, Dhaka",
    phone: "+880 1711-000103",
    openingHours: "Daily · 8:00 AM – 10:00 PM",
    productCount: 9,
    inStockCount: 8,
    categoryCount: 8,
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<CategorySummary> = {}): CategorySummary {
  return {
    id: "cat-1",
    name: "Fresh Vegetables",
    slug: "fresh-vegetables",
    description: "Seasonal vegetables from local farms.",
    imageUrl: "https://images.example.test/vegetables.jpg",
    icon: "carrot",
    sortOrder: 1,
    productCount: 5,
    ...overrides,
  };
}
