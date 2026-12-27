import type { Metadata } from "next";
import { ShoppingBasket } from "lucide-react";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = {
  title: "My Cart",
  description: "Review the items in your NityoBazar shopping cart before checkout.",
};

/** Phase 2 placeholder — replaced by the persistent server-backed cart in Phase 5. */
export default function CartPage() {
  return (
    <ComingSoon
      icon={ShoppingBasket}
      eyebrow="Opening soon"
      title="Your basket is waiting for its first item."
      description="Shopping bags and secure checkout are on their way. Once the marketplace opens, everything you add will be saved here across visits."
    />
  );
}
