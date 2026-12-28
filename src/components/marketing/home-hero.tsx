"use client";

import {
  ArrowRight,
  BadgePercent,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type ReactNode,
} from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 7000;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const trustPoints = [
  { icon: Store, label: "Trusted local stores" },
  { icon: ShieldCheck, label: "Secure payments" },
  { icon: Truck, label: "Doorstep delivery" },
] as const;

const aisles = ["Fresh produce", "Daily essentials", "Home & care"] as const;

const offerAisles = [
  { icon: Leaf, label: "Fresh produce" },
  { icon: Store, label: "Pantry staples" },
  { icon: BadgePercent, label: "Everyday savings" },
] as const;

function subscribeReducedMotion(callback: () => void): () => void {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 1 — brand story (keeps the Phase 2 hero copy and calls to action)    */
/* -------------------------------------------------------------------------- */

function BrandSlide() {
  return (
    <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 xl:gap-14">
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-forest/10 bg-paper px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soft">
          <Leaf className="size-3.5 text-leaf-deep" aria-hidden="true" />
          Bangladesh&apos;s marketplace for everyday groceries
        </p>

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

        <p className="mt-8 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          NityoBazar connects you with trusted neighbourhood grocery stores across Bangladesh.
          Compare prices, pick the freshest produce and everyday essentials, and get them
          delivered to your door.
        </p>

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
      </div>

      <div className="mx-auto w-full max-w-[30rem]">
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

          <div className="pointer-events-none absolute -right-2 top-9 z-10 animate-float sm:-right-5 sm:top-12">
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

          <div className="pointer-events-none absolute -bottom-7 -left-1 z-10 animate-float-delayed sm:-left-6">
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
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 2 — fresh produce                                                    */
/* -------------------------------------------------------------------------- */

function FreshProduceSlide() {
  return (
    <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 xl:gap-14">
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3.5 py-1.5 text-xs font-semibold text-leaf-deep">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Picked fresh · Local neighbourhood stores
        </p>

        <h2 className="mt-6 text-display text-forest">
          Fresh from your neighbourhood,{" "}
          <span className="text-leaf-deep">every morning.</span>
        </h2>

        <p className="mt-8 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          Crisp vegetables, ripe fruit and daily staples from grocers around the corner. See
          what is in stock, compare prices and fill your basket from the stores you already
          trust.
        </p>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="group h-13 px-7 text-base">
            <Link href="/shop?category=fresh-vegetables">
              Shop fresh produce
              <ArrowRight
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="h-13 px-7 text-base">
            <Link href="/shop?discounted=1">See today&apos;s offers</Link>
          </Button>
        </div>

        <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-muted">
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-leaf-soft text-leaf-deep">
              <Leaf className="size-3.5" aria-hidden="true" />
            </span>
            Seasonal picks
          </li>
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-leaf-soft text-leaf-deep">
              <Store className="size-3.5" aria-hidden="true" />
            </span>
            Local grocers
          </li>
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-leaf-soft text-leaf-deep">
              <Truck className="size-3.5" aria-hidden="true" />
            </span>
            To your door
          </li>
        </ul>
      </div>

      <div className="mx-auto w-full max-w-[30rem]">
        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2.25rem] border border-line bg-forest-deep shadow-lift">
            <Image
              src="https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?auto=format&fit=crop&w=1200&q=75"
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 480px, 90vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-forest-deep/10 to-transparent"
            />
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
              <p className="max-w-[13rem] text-lg font-bold leading-snug tracking-[-0.02em] text-cream">
                Farm-fresh picks, stocked by grocers near you.
              </p>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold text-forest-deep shadow-lift">
                <Leaf className="size-5.5" aria-hidden="true" />
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute -left-2 -top-5 z-10 animate-float sm:-left-5">
            <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper px-3.5 py-3 text-forest shadow-lift">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                <BadgePercent className="size-4.5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[0.8125rem] font-extrabold leading-tight">
                  Active offers
                </span>
                <span className="block text-[0.6875rem] font-semibold leading-tight text-muted">
                  Marked clearly on every card
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 3 — special offers                                                   */
/* -------------------------------------------------------------------------- */

function OffersSlide() {
  return (
    <div className="relative overflow-hidden rounded-[2.5rem] bg-forest-deep px-6 py-10 text-cream shadow-lift sm:px-10 sm:py-14 lg:px-14 lg:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full border border-cream/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-14 size-52 rounded-full border border-cream/10"
      />
      <div
        aria-hidden="true"
        className="surface-dots-light pointer-events-none absolute bottom-8 left-8 hidden size-28 opacity-50 lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-16 top-12 size-4 rounded-full bg-gold"
      />

      <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-3.5 py-1.5 text-xs font-semibold text-gold">
            <BadgePercent className="size-3.5" aria-hidden="true" />
            Special offers · This week&apos;s saving
          </p>

          <h2 className="mt-6 text-display text-cream">
            Bigger baskets, <span className="text-gold">smaller bills.</span>
          </h2>

          <p className="mt-7 max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
            From fresh fruit to everyday staples, browse groceries with active discounts and
            stock on hand — every price is shown in taka, with the saving worked out for you.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild variant="accent" size="lg" className="group h-13 px-7 text-base">
              <Link href="/shop?discounted=1">
                See special offers
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              className="h-13 border border-cream/25 bg-cream/5 px-7 text-base text-cream shadow-none hover:border-gold hover:bg-gold hover:text-forest-deep"
            >
              <Link href="/shop?category=fresh-fruits">Shop fresh fruit</Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <div className="relative overflow-hidden rounded-[2rem] border border-cream/12 bg-cream/6 p-6 backdrop-blur-sm sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <p className="text-overline uppercase text-gold">Deals across the aisles</p>
              <span className="flex size-11 items-center justify-center rounded-2xl bg-gold text-forest-deep shadow-lift">
                <BadgePercent className="size-5.5" aria-hidden="true" />
              </span>
            </div>

            <ul className="mt-6 space-y-3">
              {offerAisles.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-cream/10 bg-forest-deep/50 px-4 py-3.5"
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-cream/10 text-gold">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-cream">{label}</span>
                  <ArrowRight className="ml-auto size-4 text-cream/50" aria-hidden="true" />
                </li>
              ))}
            </ul>

            <p className="mt-6 text-xs leading-relaxed text-cream/70">
              Discounts apply automatically to the marked price. Stock updates live from each
              store.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

type HeroSlide = {
  id: string;
  /** Short name used in the dot controls and slide labels. */
  label: string;
  content: ReactNode;
};

const SLIDES: readonly HeroSlide[] = [
  { id: "brand", label: "Your everyday bazar", content: <BrandSlide /> },
  { id: "fresh", label: "Fresh from your neighbourhood", content: <FreshProduceSlide /> },
  { id: "offers", label: "Special offers", content: <OffersSlide /> },
];

/**
 * Three-slide promotional hero. Inactive slides remain mounted for smooth
 * crossfades but are hidden from assistive tech and removed from the tab order
 * with `inert`. Autoplay pauses on hover/focus, can be paused manually, and is
 * disabled entirely when the visitor prefers reduced motion.
 */
export function HomeHero() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const count = SLIDES.length;

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (reducedMotion || userPaused || interacting) return;

    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % count);
    }, AUTOPLAY_MS);

    return () => window.clearTimeout(timer);
  }, [count, index, interacting, reducedMotion, userPaused]);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setInteracting(false);
    }
  };

  return (
    <section
      aria-label="Promotions"
      aria-roledescription="carousel"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={handleBlur}
      className="relative overflow-hidden pb-14 pt-8 sm:pb-16 sm:pt-10 lg:pb-20 lg:pt-12"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-28 top-16 size-72 rounded-full bg-leaf-soft/80" />
        <div className="absolute -top-10 right-1/3 hidden size-40 rounded-full border border-forest/10 lg:block" />
        <div className="surface-dots absolute bottom-10 left-8 hidden h-36 w-48 opacity-50 lg:block" />
      </div>

      <div className="container-page">
        <div className="grid">
          {SLIDES.map((slide, slideIndex) => {
            const isActive = slideIndex === index;
            return (
              <motion.div
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${slideIndex + 1} of ${count}: ${slide.label}`}
                aria-hidden={!isActive}
                inert={!isActive}
                initial={false}
                animate={{ opacity: isActive ? 1 : 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "col-start-1 row-start-1 min-w-0",
                  !isActive && "pointer-events-none select-none",
                )}
              >
                {slide.content}
              </motion.div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:mt-10">
          <div className="flex items-center gap-1" role="group" aria-label="Choose a promotion slide">
            {SLIDES.map((slide, slideIndex) => {
              const isActive = slideIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(slideIndex)}
                  aria-label={`Show slide ${slideIndex + 1}: ${slide.label}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group inline-flex h-10 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block h-2.5 rounded-full transition-[width,background-color] duration-300",
                      isActive
                        ? "w-7 bg-forest"
                        : "w-2.5 bg-forest/25 group-hover:bg-forest/45",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className="inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-paper text-forest shadow-soft transition-colors hover:border-forest/30 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              <ChevronLeft className="size-4.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next slide"
              className="inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-paper text-forest shadow-soft transition-colors hover:border-forest/30 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              <ChevronRight className="size-4.5" aria-hidden="true" />
            </button>
            {!reducedMotion ? (
              <button
                type="button"
                onClick={() => setUserPaused((paused) => !paused)}
                aria-label={userPaused ? "Play promotions slideshow" : "Pause promotions slideshow"}
                aria-pressed={userPaused}
                className="inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-paper text-forest shadow-soft transition-colors hover:border-forest/30 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              >
                {userPaused ? (
                  <Play className="size-4" aria-hidden="true" />
                ) : (
                  <Pause className="size-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
