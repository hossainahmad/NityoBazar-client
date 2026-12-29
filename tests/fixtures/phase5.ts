import type { SessionUser } from "@/types/auth";
import type {
  CartGroupSummary,
  CartProductSummary,
  CartStoreSummary,
  ResolvedCart,
  ResolvedCartGroup,
  ResolvedCartItem,
} from "@/types/cart";
import type {
  CheckoutPreview,
  CustomerOrderGroup,
  CustomerOrderOverview,
  DeliveryAddressInput,
  PaymentMethod,
  PublicOrder,
  PublicOrderItem,
  PublicOrderStore,
} from "@/types/orders";
import type { PaymentStatus, PublicPayment } from "@/types/payments";
import type { ProfileAddress, UserProfile } from "@/types/profile";

export function makeUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: "user-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    role: "customer",
    status: "active",
    provider: "local",
    photoUrl: null,
    phone: "+8801711000000",
    createdAt: "2026-01-10T08:00:00.000Z",
    ...overrides,
  };
}

export function makeAddress(overrides: Partial<ProfileAddress> = {}): ProfileAddress {
  return {
    id: "addr-1",
    label: "Home",
    recipient: "Ayesha Rahman",
    phone: "+8801711000000",
    address: "House 12, Road 5, Dhanmondi",
    area: "Dhanmondi",
    city: "Dhaka",
    postcode: "1205",
    isDefault: true,
    ...overrides,
  };
}

export function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    ...makeUser(),
    addresses: [],
    updatedAt: "2026-01-10T08:00:00.000Z",
    ...overrides,
  };
}

export function makeCartStore(overrides: Partial<CartStoreSummary> = {}): CartStoreSummary {
  return {
    id: "store-1",
    name: "Shonali Bazar",
    slug: "shonali-bazar",
    logoUrl: null,
    address: "House 12, Road 5, Dhanmondi, Dhaka",
    phone: "+880 1711-000103",
    isActive: true,
    ...overrides,
  };
}

export function makeCartProduct(overrides: Partial<CartProductSummary> = {}): CartProductSummary {
  return {
    id: "product-1",
    name: "Fresh Tomatoes",
    slug: "fresh-tomatoes",
    image: "https://images.example.test/tomatoes.jpg",
    unit: "1 kg",
    regularPrice: 6000,
    discountedPrice: 5200,
    effectivePrice: 5200,
    discountPercent: 13,
    stock: 40,
    inStock: true,
    isActive: true,
    ...overrides,
  };
}

export function makeCartItem(overrides: Partial<ResolvedCartItem> = {}): ResolvedCartItem {
  const product = overrides.product === undefined ? makeCartProduct() : overrides.product;
  const quantity = overrides.quantity ?? 2;
  const regularPrice = product?.regularPrice ?? 0;
  const effectivePrice = product?.effectivePrice ?? regularPrice;
  return {
    productId: product?.id ?? "product-1",
    product,
    quantity,
    available: true,
    reason: null,
    lineSubtotal: regularPrice * quantity,
    lineDiscount: (regularPrice - effectivePrice) * quantity,
    lineTotal: effectivePrice * quantity,
    ...overrides,
  };
}

export function makeGroupSummary(overrides: Partial<CartGroupSummary> = {}): CartGroupSummary {
  return {
    itemCount: 2,
    subtotal: 12000,
    discountTotal: 1600,
    deliveryCharge: 6000,
    total: 16400,
    freeDeliveryApplied: false,
    ...overrides,
  };
}

export function makeCartGroup(overrides: Partial<ResolvedCartGroup> = {}): ResolvedCartGroup {
  const items = overrides.items ?? [makeCartItem()];
  return {
    store: makeCartStore(),
    items,
    summary: makeGroupSummary(),
    ...overrides,
  };
}

/** Default cart: 2 × Fresh Tomatoes from Shonali Bazar, totals ৳164. */
export function makeCart(overrides: Partial<ResolvedCart> = {}): ResolvedCart {
  const items = overrides.items ?? [makeCartItem()];
  const groups = overrides.groups ?? [makeCartGroup({ items })];
  return {
    items,
    groups,
    summary: {
      itemCount: 2,
      subtotal: 12000,
      discountTotal: 1600,
      deliveryCharge: 6000,
      total: 16400,
      unavailableCount: 0,
      deliveryFee: 6000,
      freeDeliveryThreshold: 150000,
    },
    ...overrides,
  };
}

export function makeEmptyCart(): ResolvedCart {
  return {
    items: [],
    groups: [],
    summary: {
      itemCount: 0,
      subtotal: 0,
      discountTotal: 0,
      deliveryCharge: 0,
      total: 0,
      unavailableCount: 0,
      deliveryFee: 6000,
      freeDeliveryThreshold: 150000,
    },
  };
}

export const defaultDeliveryAddress: DeliveryAddressInput = {
  name: "Ayesha Rahman",
  phone: "+8801711000000",
  address: "House 12, Road 5, Dhanmondi",
  city: "Dhaka",
  note: "Call before arriving",
};

export function makePayment(overrides: Partial<PublicPayment> = {}): PublicPayment {
  return {
    id: "payment-1",
    paymentNumber: "PAY-20261228-0001",
    checkoutGroup: "group-1",
    method: "cod",
    provider: "cod",
    amount: 16400,
    status: "pending",
    providerRef: null,
    validationId: null,
    paidAt: null,
    failureReason: null,
    createdAt: "2026-12-28T09:00:00.000Z",
    updatedAt: "2026-12-28T09:00:00.000Z",
    ...overrides,
  };
}

export function makeOrderStore(overrides: Partial<PublicOrderStore> = {}): PublicOrderStore {
  return {
    id: "store-1",
    name: "Shonali Bazar",
    slug: "shonali-bazar",
    logoUrl: null,
    address: "House 12, Road 5, Dhanmondi, Dhaka",
    phone: "+880 1711-000103",
    ...overrides,
  };
}

export function makeOrderItem(overrides: Partial<PublicOrderItem> = {}): PublicOrderItem {
  return {
    productId: "product-1",
    name: "Fresh Tomatoes",
    image:
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
    unit: "1 kg",
    regularPrice: 6000,
    unitPrice: 5200,
    quantity: 2,
    lineTotal: 10400,
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<PublicOrder> = {}): PublicOrder {
  return {
    id: "order-1",
    orderNumber: "NB-20261228-0001",
    checkoutGroup: "group-1",
    store: makeOrderStore(),
    items: [makeOrderItem()],
    subtotal: 12000,
    discountTotal: 1600,
    deliveryCharge: 6000,
    total: 16400,
    deliveryAddress: defaultDeliveryAddress,
    paymentMethod: "cod",
    paymentStatus: "unpaid",
    status: "pending",
    statusHistory: [
      {
        status: "pending",
        at: "2026-12-28T09:00:00.000Z",
        by: "user-1",
        note: "Order placed",
      },
    ],
    cancelledBy: null,
    cancelReason: null,
    createdAt: "2026-12-28T09:00:00.000Z",
    updatedAt: "2026-12-28T09:00:00.000Z",
    ...overrides,
  };
}

export function makeOrderGroup(overrides: Partial<CustomerOrderGroup> = {}): CustomerOrderGroup {
  const orders = overrides.orders ?? [makeOrder()];
  return {
    checkoutGroup: "group-1",
    createdAt: "2026-12-28T09:00:00.000Z",
    paymentMethod: "cod",
    paymentStatus: "unpaid",
    total: 16400,
    itemCount: 2,
    canCancel: true,
    orders,
    payment: makePayment(),
    ...overrides,
  };
}

export function makeOverview(overrides: Partial<CustomerOrderOverview> = {}): CustomerOrderOverview {
  return {
    totalOrders: 3,
    pendingOrders: 1,
    completedOrders: 1,
    cancelledOrders: 1,
    recentOrders: [makeOrder()],
    ...overrides,
  };
}

export function makeCheckoutPreview(overrides: Partial<CheckoutPreview> = {}): CheckoutPreview {
  return {
    groups: [makeCartGroup()],
    summary: makeCart().summary,
    deliveryAddress: defaultDeliveryAddress,
    paymentMethod: "cod",
    paymentOptions: { cod: true, sslcommerz: false },
    ...overrides,
  };
}

export function makePaymentWithStatus(
  status: PaymentStatus,
  overrides: Partial<PublicPayment> = {},
): PublicPayment {
  return makePayment({
    status,
    paidAt: status === "paid" ? "2026-12-28T09:05:00.000Z" : null,
    ...overrides,
  });
}

export function makeOrderWithPayment(
  paymentStatus: PublicOrder["paymentStatus"],
  overrides: Partial<PublicOrder> = {},
): PublicOrder {
  return makeOrder({ paymentStatus, ...overrides });
}

export function makeMethodPayment(method: PaymentMethod): PublicPayment {
  return makePayment({
    method,
    provider: method === "cod" ? "cod" : "sslcommerz",
  });
}
