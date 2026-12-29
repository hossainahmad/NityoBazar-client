/** Cart types mirroring `server/src/modules/carts/cart.service.ts`. All money is integer poisha. */

export type CartProductSummary = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  unit: string;
  regularPrice: number;
  discountedPrice: number | null;
  effectivePrice: number;
  discountPercent: number;
  stock: number;
  inStock: boolean;
  isActive: boolean;
};

export type CartStoreSummary = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  address: string | null;
  phone: string | null;
  isActive: boolean;
};

export type ResolvedCartItem = {
  productId: string;
  product: CartProductSummary | null;
  quantity: number;
  available: boolean;
  reason: string | null;
  lineSubtotal: number;
  lineDiscount: number;
  lineTotal: number;
};

export type CartGroupSummary = {
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  deliveryCharge: number;
  total: number;
  freeDeliveryApplied: boolean;
};

export type ResolvedCartGroup = {
  store: CartStoreSummary | null;
  items: ResolvedCartItem[];
  summary: CartGroupSummary;
};

export type CartSummary = {
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  deliveryCharge: number;
  total: number;
  unavailableCount: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
};

export type ResolvedCart = {
  items: ResolvedCartItem[];
  groups: ResolvedCartGroup[];
  summary: CartSummary;
};

export type CartResponse = {
  cart: ResolvedCart;
};
