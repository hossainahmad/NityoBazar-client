import { ArrowLeft, Leaf } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";

const linkFocus =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-cream";

const marketNotes = [
  {
    number: "01",
    title: "One basket, many stores",
    body: "Shop fresh produce, pantry staples and home essentials from neighbourhood grocers in one order.",
  },
  {
    number: "02",
    title: "Prices in taka, stock live",
    body: "See real prices, units and what is on the shelf right now before you add it to your basket.",
  },
  {
    number: "03",
    title: "Pay your way",
    body: "Cash on delivery or Stripe. Totals are checked on our servers before you confirm.",
  },
] as const;

/** Focused authentication shell: minimal brand chrome, no storefront navigation. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="border-b border-forest/15 bg-cream">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Link href="/" aria-label="NityoBazar home" className={linkFocus}>
            <Logo variant="full" className="h-10 w-auto" preload />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-sm border border-forest/25 px-3 py-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex flex-1 flex-col lg:flex-row">
        <aside className="relative hidden overflow-hidden bg-forest-deep px-10 py-12 text-cream lg:flex lg:w-[46%] lg:flex-col lg:justify-between xl:px-14 xl:py-16">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gold" />
          <div className="max-w-lg">
            <p className="flex items-center gap-2.5 text-overline uppercase text-gold">
              <span aria-hidden="true" className="h-px w-6 bg-gold" />
              The neighbourhood market, online
            </p>
            <p className="mt-7 font-display text-display text-cream">
              Your everyday bazar, <span className="italic text-gold">made effortless.</span>
            </p>
            <p className="mt-6 max-w-md text-base leading-relaxed text-cream/75">
              NityoBazar connects you with trusted neighbourhood grocery stores across
              Bangladesh — one basket, one secure checkout, delivered to your door.
            </p>

            <ul className="mt-10 divide-y divide-cream/15 border-y border-cream/15">
              {marketNotes.map((note) => (
                <li key={note.number} className="grid grid-cols-[2.5rem_1fr] gap-3 py-4">
                  <span className="font-display text-lg font-bold leading-none text-gold">
                    {note.number}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-cream">{note.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-cream/70">
                      {note.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-10 flex items-center justify-between gap-6 border-t border-cream/15 pt-6 text-xs text-cream/65">
            <span>Fresh groceries from trusted local stores.</span>
            <Logo variant="mark" className="h-12 w-auto shrink-0" alt="" />
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
            {children}
          </div>
          <footer className="flex items-center justify-center gap-2 pb-6 text-xs text-muted">
            <Leaf className="size-3.5 text-leaf-deep" aria-hidden="true" />
            NityoBazar · Your Everyday Bazar.
          </footer>
        </div>
      </main>
    </div>
  );
}
