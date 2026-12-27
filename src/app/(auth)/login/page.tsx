import type { Metadata } from "next";
import { LogIn } from "lucide-react";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your NityoBazar account to shop, track orders and manage deliveries.",
};

/** Phase 2 placeholder — replaced by the real login form with intended-route redirect in Phase 5. */
export default function LoginPage() {
  return (
    <ComingSoon
      icon={LogIn}
      eyebrow="Accounts opening soon"
      title="Welcome back is almost ready."
      description="Sign in with your email or Google account to fill your basket, check out faster and follow every delivery. New here? You can already create an account."
      primaryAction={{ label: "Create an account", href: "/register" }}
      secondaryAction={{ label: "Back to home", href: "/" }}
      className="w-full py-4 sm:py-8"
    />
  );
}
