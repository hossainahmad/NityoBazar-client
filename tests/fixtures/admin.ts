import type {
  AdminAnalytics,
  AdminCategory,
  AdminManager,
  AdminOverview,
  AdminStore,
  AdminTransaction,
} from "@/types/admin";
import type { SessionUser } from "@/types/auth";
import { makeUser } from "./phase5";

export function makeAdminUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return makeUser({
    id: "admin-1",
    name: "Nadia Admin",
    email: "admin@example.com",
    role: "admin",
    phone: null,
    ...overrides,
  });
}

export function makeAdminManager(overrides: Partial<AdminManager> = {}): AdminManager {
  return {
    id: "manager-1",
    name: "Karim Manager",
    email: "manager@example.com",
    role: "manager",
    status: "pending",
    provider: "local",
    photoUrl: null,
    phone: null,
    createdAt: "2026-12-01T09:00:00.000Z",
    ...overrides,
  };
}

export function makeAdminStore(overrides: Partial<AdminStore> = {}): AdminStore {
  return {
    id: "store-1",
    name: "Shonali Bazar",
    slug: "shonali-bazar",
    description: "A trusted neighbourhood grocer in Dhanmondi.",
    logoUrl: null,
    coverUrl: null,
    address: "House 12, Road 5, Dhanmondi, Dhaka",
    phone: "+880 1711-000103",
    openingHours: "8:00 AM – 10:00 PM daily",
    isActive: true,
    manager: {
      id: "manager-1",
      name: "Karim Manager",
      email: "manager@example.com",
      status: "active",
    },
    productCount: 9,
    activeProductCount: 8,
    orderCount: 4,
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
    ...overrides,
  };
}

export function makeAdminCategory(overrides: Partial<AdminCategory> = {}): AdminCategory {
  return {
    id: "cat-1",
    name: "Fresh Vegetables",
    slug: "fresh-vegetables",
    description: "Seasonal vegetables from local farms.",
    imageUrl: null,
    icon: "carrot",
    isActive: true,
    sortOrder: 1,
    productCount: 5,
    createdAt: "2026-01-02T08:00:00.000Z",
    updatedAt: "2026-01-02T08:00:00.000Z",
    ...overrides,
  };
}

export function makeAdminTransaction(overrides: Partial<AdminTransaction> = {}): AdminTransaction {
  return {
    id: "txn-1",
    transactionId: "TXN-20261228-0001",
    paymentNumber: "PAY-20261228-0001",
    checkoutGroup: "CHK-20261228-0001",
    orderNumbers: ["NB-20261228-0001"],
    customer: { id: "user-1", name: "Ayesha Rahman", email: "ayesha@example.com" },
    amount: 16400,
    method: "cod",
    status: "success",
    providerStatus: null,
    occurredAt: "2026-12-28T10:15:00.000Z",
    createdAt: "2026-12-28T10:15:00.000Z",
    ...overrides,
  };
}

export function makeAdminOverview(overrides: Partial<AdminOverview> = {}): AdminOverview {
  return {
    totalCustomers: 12,
    activeCustomers: 10,
    pendingManagers: 2,
    activeManagers: 3,
    totalManagers: 6,
    totalStores: 5,
    activeStores: 4,
    totalCategories: 8,
    activeCategories: 7,
    totalProducts: 40,
    activeProducts: 35,
    lowStockProducts: 4,
    outOfStockProducts: 2,
    totalOrders: 9,
    pendingOrders: 2,
    deliveredOrders: 5,
    cancelledOrders: 1,
    totalRevenue: 123400,
    totalTransactions: 11,
    successfulTransactions: 8,
    recentOrders: [
      {
        id: "order-1",
        orderNumber: "NB-20261228-0001",
        storeName: "Shonali Bazar",
        customerName: "Ayesha Rahman",
        total: 16400,
        status: "pending",
        paymentStatus: "unpaid",
        createdAt: "2026-12-28T10:15:00.000Z",
      },
    ],
    ...overrides,
  };
}

export function makeAdminAnalytics(overrides: Partial<AdminAnalytics> = {}): AdminAnalytics {
  return {
    range: { days: 14, from: "2026-12-15", to: "2026-12-28" },
    salesByDay: [
      { date: "2026-12-27", revenue: 25000, orders: 2, deliveredOrders: 1 },
      { date: "2026-12-28", revenue: 50000, orders: 3, deliveredOrders: 2 },
    ],
    ordersByStatus: [
      { status: "pending", count: 2 },
      { status: "delivered", count: 5 },
    ],
    revenueByStore: [
      { storeId: "store-1", name: "Shonali Bazar", slug: "shonali-bazar", revenue: 75000, orders: 3 },
    ],
    topProducts: [
      { productId: "product-1", name: "Fresh Tomatoes", quantity: 6, revenue: 18000 },
    ],
    ...overrides,
  };
}
