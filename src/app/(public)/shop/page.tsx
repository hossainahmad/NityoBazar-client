import type { Metadata } from "next";
import { Store } from "lucide-react";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse fresh groceries and everyday essentials from trusted local stores on NityoBazar.",
};

/** Phase 2 placeholder — replaced by the real catalogue with search, filters and pagination in Phase 4. */
export default function ShopPage() {
  return (
    <ComingSoon
      icon={Store}
      eyebrow="Opening soon"
      title="The shelves are being stocked."
      description="Our marketplace opens shortly with fresh produce, household staples and trusted local stores — all in one place. Come back soon to fill your basket."
    />
  );
}
