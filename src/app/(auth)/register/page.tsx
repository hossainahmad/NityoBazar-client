import type { Metadata } from "next";
import { UserPlus } from "lucide-react";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a NityoBazar account as a shopper or a store manager.",
};

/** Phase 2 placeholder — replaced by the real registration form (customer / store manager) in Phase 5. */
export default function RegisterPage() {
  return (
    <ComingSoon
      icon={UserPlus}
      eyebrow="Accounts opening soon"
      title="Your NityoBazar account starts here."
      description="Shoppers and store managers will soon be able to register with an email address or Google account. Already registered? Head to the login page."
      primaryAction={{ label: "Go to login", href: "/login" }}
      secondaryAction={{ label: "Back to home", href: "/" }}
      className="w-full py-4 sm:py-8"
    />
  );
}
