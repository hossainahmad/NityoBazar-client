import { ArrowRight, Leaf, ShieldCheck, Store, Truck } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";

const trustPoints = [
  { icon: Store, label: "Trusted local stores" },
  { icon: ShieldCheck, label: "Secure payments" },
  { icon: Truck, label: "Doorstep delivery" },
] as const;

const aisles = ["Fresh produce", "Daily essentials", "Home & care"] as const;

/**
 * Phase 2 brand-foundation hero. The full three-slide promotional hero is
 * implemented with backend-driven content in Phase 4.
 */
export function HomeHero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden pb-20 pt-12 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-28 top-16 size-72 rounded-full bg-leaf-soft/80" />
        <div className="absolute -top-10 right-1/3 hidden size-40 rounded-full border border-forest/10 lg:block" />
        <div className="surface-dots absolute bottom-10 left-8 hidden h-36 w-48 opacity-50 lg:block" />
      </div>

      <div className="container-page grid items-center gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 xl:gap-14">
        {/* Copy */}
        <div className="max-w-2xl">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-forest/10 bg-paper px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soft">
              <Leaf className="size-3.5 text-leaf-deep" aria-hidden="true" />
              Bangladesh&apos;s marketplace for everyday groceries
            </p>
          </Reveal>

          <Reveal delay={0.06}>
            <h1 id="hero-heading" className="mt-6 text-display text-forest">
              Your everyday bazar,{" "}
              <span className="relative inline-block text-leaf-deep">
                made effortless.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 16"
                  preserveAspectRatio="none"
                  fill="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-gold sm:-bottom-3 sm:h-4"
                >
                  <path
                    d="M4 11.5C58 4.5 143 2.5 296 7.5"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="mt-8 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              NityoBazar connects you with trusted neighbourhood grocery stores across Bangladesh.
              Compare prices, pick the freshest produce and everyday essentials, and get them
              delivered to your door.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="group h-13 px-7 text-base">
                <Link href="/shop">
                  Start shopping
                  <ArrowRight
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="h-13 px-7 text-base">
                <Link href="#why-nityobazar">Why NityoBazar</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.24}>
            <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-muted">
              {trustPoints.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-forest-soft text-forest">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* Brand composition */}
        <Reveal delay={0.14} className="mx-auto w-full max-w-[30rem]">
          <div className="relative">
            <div className="relative overflow-hidden rounded-[2.25rem] bg-forest-deep p-6 text-cream shadow-lift sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border border-cream/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 size-36 rounded-full border border-cream/10"
              />
              <div
                aria-hidden="true"
                className="surface-dots-light pointer-events-none absolute bottom-8 left-6 size-24 opacity-60"
              />

              <div className="relative flex items-center gap-2 text-cream/85">
                <span className="flex size-7 items-center justify-center rounded-full bg-gold text-forest-deep">
                  <Leaf className="size-3.5" aria-hidden="true" />
                </span>
                <p className="text-overline uppercase">The fresh way to shop</p>
              </div>

              <div className="relative mt-6 flex items-center justify-center rounded-[1.75rem] bg-cream px-6 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                <Logo variant="mark" className="h-36 w-auto sm:h-44" alt="" />
              </div>

              <div className="relative mt-6">
                <p className="text-lg font-bold leading-snug tracking-[-0.02em] text-cream sm:text-xl">
                  One basket. Every aisle.
                  <br className="hidden sm:block" /> From stores you trust.
                </p>
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Popular aisles">
                  {aisles.map((aisle) => (
                    <li
                      key={aisle}
                      className="rounded-full border border-cream/15 bg-cream/5 px-3 py-1.5 text-xs font-semibold text-cream/90"
                    >
                      {aisle}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Floating info cards */}
            <div className="absolute -right-2 top-9 z-10 animate-float sm:-right-5 sm:top-12">
              <div className="flex items-center gap-2.5 rounded-2xl border border-gold/50 bg-gold px-3.5 py-3 text-forest-deep shadow-lift">
                <span className="flex size-9 items-center justify-center rounded-xl bg-forest-deep/10">
                  <Truck className="size-4.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[0.8125rem] font-extrabold leading-tight">
                    Free delivery
                  </span>
                  <span className="block text-[0.6875rem] font-semibold leading-tight text-forest-deep/85">
                    on store orders over {formatBDT(siteConfig.delivery.freeThreshold)}
                  </span>
                </span>
              </div>
            </div>

            <div className="absolute -bottom-7 -left-1 z-10 animate-float-delayed sm:-left-6">
              <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper px-3.5 py-3 text-forest shadow-lift">
                <span className="flex size-9 items-center justify-center rounded-xl bg-leaf-soft text-forest">
                  <Store className="size-4.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[0.8125rem] font-extrabold leading-tight">
                    Trusted local stores
                  </span>
                  <span className="block text-[0.6875rem] font-semibold leading-tight text-muted">
                    One basket, one checkout
                  </span>
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
