/**
 * Central site configuration. Update contact details and social handles here
 * once official channels are confirmed (see PROJECT_PLAN.md §6).
 */
export const siteConfig = {
  name: "NityoBazar",
  tagline: "Your Everyday Bazar.",
  shortDescription: "Smart Grocery Marketplace & Delivery System",
  description:
    "NityoBazar connects you with trusted local grocery stores across Bangladesh. Compare prices, shop fresh produce and everyday essentials, and get them delivered to your door.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  locale: "en_BD",
  currency: "BDT",
  currencySymbol: "৳",
  contact: {
    supportEmail: "support@nityobazar.com.bd",
    email: "hello@nityobazar.com.bd",
    phoneDisplay: "+880 1700-000000",
    phoneHref: "tel:+8801700000000",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh",
    hours: "Saturday – Thursday · 9:00 AM – 9:00 PM",
  },
  social: {
    // Official handles are placeholders until brand accounts are registered.
    facebook: "https://www.facebook.com/nityobazar",
    instagram: "https://www.instagram.com/nityobazar",
    x: "https://x.com/nityobazar",
    youtube: "https://www.youtube.com/@nityobazar",
  },
  /** Business rules in poisha — mirrored by the server config in Phase 3. */
  delivery: {
    fee: 6000,
    freeThreshold: 150000,
  },
} as const;

export type SiteConfig = typeof siteConfig;
