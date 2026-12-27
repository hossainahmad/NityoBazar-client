import { ArrowLeft, Leaf } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";

const linkFocus =
  "rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-cream";

/** Focused authentication shell: minimal brand chrome, no storefront navigation. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-28 -z-0 size-72 rounded-full bg-leaf-soft"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-10 -z-0 size-64 rounded-full border border-forest/10"
      />
      <div
        aria-hidden="true"
        className="surface-dots pointer-events-none absolute right-10 top-12 -z-0 hidden h-36 w-52 opacity-40 lg:block"
      />

      <header className="relative z-10">
        <div className="container-page flex h-20 items-center justify-between">
          <Link href="/" aria-label="NityoBazar home" className={linkFocus}>
            <Logo variant="full" className="h-10 w-auto" preload />
          </Link>
          <Link
            href="/"
            className={`inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-forest transition-colors hover:text-leaf-deep ${linkFocus}`}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main id="main-content" className="relative z-10 flex flex-1 flex-col items-center justify-center py-10">
        {children}
      </main>

      <footer className="relative z-10 flex items-center justify-center gap-2 py-6 text-xs text-muted">
        <Leaf className="size-3.5 text-leaf-deep" aria-hidden="true" />
        NityoBazar · Your Everyday Bazar.
      </footer>
    </div>
  );
}
