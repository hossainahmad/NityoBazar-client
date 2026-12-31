import { ArrowLeft, Leaf } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";

const linkFocus =
  "rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-cream";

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
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-24 size-72 rounded-full bg-leaf/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full bg-gold/10 blur-3xl"
      />

      <header className="relative">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Link href="/" aria-label="NityoBazar home" className={linkFocus}>
            <Logo variant="full" className="h-10 w-auto" preload />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-semibold text-forest shadow-soft transition-colors hover:border-forest/30 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main id="main-content" className="relative flex flex-1 flex-col lg:flex-row">
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
          {children}
        </div>

        <aside className="relative m-4 mt-0 hidden overflow-hidden rounded-[2rem] bg-forest-deep px-10 py-12 text-cream shadow-lift lg:m-6 lg:ml-0 lg:flex lg:w-[44%] lg:flex-col lg:justify-between xl:px-14 xl:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-leaf/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-gold/15 blur-3xl"
          />

          <div className="relative max-w-lg">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-3.5 py-1.5 text-overline uppercase text-gold-soft">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
              The neighbourhood market, online
            </p>
            <p className="mt-7 font-display text-display text-cream">
              Your everyday bazar, <span className="text-gold">made effortless.</span>
            </p>
            <p className="mt-6 max-w-md text-base leading-relaxed text-cream/80">
              NityoBazar connects you with trusted neighbourhood grocery stores across
              Bangladesh — one basket, one secure checkout, delivered to your door.
            </p>

            <ul className="mt-10 flex flex-col gap-3">
              {marketNotes.map((note) => (
                <li
                  key={note.number}
                  className="flex items-start gap-3.5 rounded-2xl border border-cream/10 bg-cream/5 p-4"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-forest-deep">
                    {note.number}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-cream">{note.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-cream/75">
                      {note.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-10 flex items-center justify-between gap-6 border-t border-cream/10 pt-6 text-xs text-cream/65">
            <span>Fresh groceries from trusted local stores.</span>
            <Logo variant="mark" className="h-12 w-auto shrink-0" alt="" />
          </div>
        </aside>
      </main>

      <footer className="relative flex items-center justify-center gap-2 pb-6 text-xs text-muted">
        <Leaf className="size-3.5 text-leaf-deep" aria-hidden="true" />
        NityoBazar · Your Everyday Bazar.
      </footer>
    </div>
  );
}
