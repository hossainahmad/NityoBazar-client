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
    <div className="grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 xl:gap-16">
      <div className="border-l-2 border-forest pl-5 sm:pl-7 lg:py-4">
        <p className="flex items-center gap-2.5 text-overline uppercase text-gold-deep">
          <span aria-hidden="true" className="h-px w-6 bg-gold-deep" />
          Neighbourhood grocers, one basket
        </p>

        <h1 id="hero-heading" className="mt-5 text-display text-forest">
          Your everyday bazar,{" "}
          <span className="italic text-leaf-deep">made effortless.</span>
        </h1>

        <p className="mt-7 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          NityoBazar connects you with trusted neighbourhood grocery stores across Bangladesh.
          Compare prices, pick the freshest produce and everyday essentials, and get them
          delivered to your door.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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

        <ul className="mt-9 grid max-w-xl gap-y-3 border-t border-line pt-5 text-sm font-medium text-muted sm:grid-cols-3 sm:gap-y-0">
          {trustPoints.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 sm:border-l sm:border-line sm:pl-4 sm:first:border-l-0 sm:first:pl-0"
            >
              <Icon className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-forest/20 bg-forest-deep">
          <Image
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=80"
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 560px, 92vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/25 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
            <div>
              <p className="text-overline uppercase text-gold">Market note · No. 01</p>
              <p className="mt-2 max-w-sm text-heading text-cream">
                One basket. Every aisle.
                <br className="hidden sm:block" /> From stores you trust.
              </p>
            </div>
            <Logo variant="mark" className="hidden h-16 w-auto shrink-0 sm:block" alt="" />
          </div>
        </div>

        <div className="relative z-10 -mt-5 mr-4 ml-auto flex w-[17.5rem] max-w-[calc(100%-2rem)] items-stretch border border-forest-deep bg-gold text-forest-deep shadow-[4px_4px_0_var(--color-forest-deep)]">
          <span className="flex w-11 shrink-0 items-center justify-center border-r border-dashed border-forest-deep/50">
            <Truck className="size-4.5" aria-hidden="true" />
          </span>
          <span className="px-3.5 py-2.5">
            <span className="block text-overline uppercase">Delivery note</span>
            <span className="mt-1 block text-sm font-extrabold leading-tight">
              Free delivery on store orders over {formatBDT(siteConfig.delivery.freeThreshold)}
            </span>
          </span>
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
    <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 xl:gap-16">
      <div className="relative order-2 lg:order-1">
        <div className="overflow-hidden rounded-md border border-forest/20 bg-paper">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-overline uppercase text-muted">
            <span>Morning crate</span>
            <span className="text-gold-deep">No. 02</span>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden bg-forest-deep">
            <Image
              src="https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?auto=format&fit=crop&w=1200&q=75"
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 520px, 92vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-forest-deep/10 to-transparent"
            />
            <p className="absolute inset-x-5 bottom-5 max-w-[15rem] font-display text-xl font-bold leading-snug text-cream sm:text-2xl">
              Farm-fresh picks, stocked by grocers near you.
            </p>
            <span className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-sm border border-gold/60 bg-gold text-forest-deep">
              <Leaf className="size-5" aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="relative z-10 -mt-4 ml-4 w-fit max-w-[calc(100%-2rem)] border border-line bg-paper px-4 py-3 text-forest shadow-[4px_4px_0_var(--color-line)]">
          <p className="text-overline uppercase text-gold-deep">Active offers</p>
          <p className="mt-1 text-sm font-bold">Marked clearly on every product card</p>
        </div>
      </div>

      <div className="order-1 border-l-2 border-forest pl-5 sm:pl-7 lg:order-2 lg:py-4">
        <p className="flex items-center gap-2.5 text-overline uppercase text-gold-deep">
          <span aria-hidden="true" className="h-px w-6 bg-gold-deep" />
          Fresh produce · Local stores
        </p>

        <h2 className="mt-5 text-display text-forest">
          Fresh from your neighbourhood,{" "}
          <span className="italic text-leaf-deep">every morning.</span>
        </h2>

        <p className="mt-7 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          Crisp vegetables, ripe fruit and daily staples from grocers around the corner. See
          what is in stock, compare prices and fill your basket from the stores you already
          trust.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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

        <ul className="mt-9 grid max-w-xl gap-y-3 border-t border-line pt-5 text-sm font-medium text-muted sm:grid-cols-3 sm:gap-y-0">
          <li className="flex items-center gap-2 sm:border-l sm:border-line sm:pl-4 sm:first:border-l-0 sm:first:pl-0">
            <Leaf className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            Seasonal picks
          </li>
          <li className="flex items-center gap-2 sm:border-l sm:border-line sm:pl-4">
            <Store className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            Local grocers
          </li>
          <li className="flex items-center gap-2 sm:border-l sm:border-line sm:pl-4">
            <Truck className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            To your door
          </li>
        </ul>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 3 — special offers                                                   */
/* -------------------------------------------------------------------------- */

function OffersSlide() {
  return (
    <div className="relative overflow-hidden rounded-md border border-forest-deep bg-forest-deep px-6 py-10 text-cream sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gold" />

      <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
        <div className="border-l-2 border-gold pl-5 sm:pl-7">
          <p className="flex items-center gap-2.5 text-overline uppercase text-gold">
            <span aria-hidden="true" className="h-px w-6 bg-gold" />
            Special offers · This week&apos;s saving
          </p>

          <h2 className="mt-5 text-display text-cream">
            Bigger baskets, <span className="italic text-gold">smaller bills.</span>
          </h2>

          <p className="mt-7 max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
            From fresh fruit to everyday staples, browse groceries with active discounts and
            stock on hand — every price is shown in taka, with the saving worked out for you.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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
              className="h-13 border border-cream/30 bg-transparent px-7 text-base text-cream hover:border-gold hover:bg-gold hover:text-forest-deep"
            >
              <Link href="/shop?category=fresh-fruits">Shop fresh fruit</Link>
            </Button>
          </div>
        </div>

        <div className="border border-gold/40 bg-cream p-5 text-forest shadow-[6px_6px_0_var(--color-gold)] sm:p-6">
          <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-forest/25 pb-4">
            <div>
              <p className="text-overline uppercase text-gold-deep">Market docket</p>
              <p className="mt-1.5 font-display text-xl font-bold leading-tight">
                Deals across the aisles
              </p>
            </div>
            <BadgePercent className="size-6 shrink-0 text-gold-deep" aria-hidden="true" />
          </div>

          <ul className="divide-y divide-dashed divide-forest/20">
            {offerAisles.map(({ icon: Icon, label }, offerIndex) => (
              <li key={label} className="flex items-center gap-3 py-3.5">
                <span className="font-display text-lg font-bold tabular-nums text-gold-deep">
                  {String(offerIndex + 1).padStart(2, "0")}
                </span>
                <Icon className="size-4.5 shrink-0 text-leaf-deep" aria-hidden="true" />
                <span className="text-sm font-semibold text-forest">{label}</span>
                <ArrowRight className="ml-auto size-4 shrink-0 text-forest/45" aria-hidden="true" />
              </li>
            ))}
          </ul>

          <p className="mt-4 border-t border-forest/15 pt-3 text-xs leading-relaxed text-muted">
            Discounts apply automatically to the marked price. Stock updates live from each
            store.
          </p>
        </div>
      </div>
    </div>
  );
}

type HeroSlide = {
  id: string;
  /** Short name used in the slide labels and section tabs. */
  label: string;
  content: ReactNode;
};

const SLIDES: readonly HeroSlide[] = [
  {
    id: "brand",
    label: "Your everyday bazar",
    content: <BrandSlide />,
  },
  {
    id: "fresh",
    label: "Fresh from your neighbourhood",
    content: <FreshProduceSlide />,
  },
  {
    id: "offers",
    label: "Special offers",
    content: <OffersSlide />,
  },
];

/**
 * Three-slide promotional hero, laid out like a printed market broadsheet.
 * Inactive slides remain mounted for smooth crossfades but are hidden from
 * assistive tech and removed from the tab order with `inert`. Autoplay pauses
 * on hover/focus, can be paused manually, and is disabled entirely when the
 * visitor prefers reduced motion.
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

  const controlClass =
    "inline-flex size-9 items-center justify-center rounded-sm border border-forest/25 bg-paper text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

  return (
    <section
      aria-label="Promotions"
      aria-roledescription="carousel"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={handleBlur}
      className="relative overflow-hidden border-b border-line pb-10 pt-7 sm:pb-12 sm:pt-9 lg:pb-14 lg:pt-11"
    >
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
                transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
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

        <div className="mt-9 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-forest/15 pt-4 sm:mt-11">
          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-1"
            role="group"
            aria-label="Choose a promotion slide"
          >
            {SLIDES.map((slide, slideIndex) => {
              const isActive = slideIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(slideIndex)}
                  aria-label={`Show slide ${slideIndex + 1}: ${slide.label}`}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 border-b-2 px-0.5 text-[0.6875rem] font-bold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                    isActive
                      ? "border-forest text-forest"
                      : "border-transparent text-muted hover:border-forest/30 hover:text-forest",
                  )}
                >
                  <span
                    aria-hidden="true"
                    data-index={String(slideIndex + 1).padStart(2, "0")}
                    className={cn(
                      "font-display text-sm tabular-nums before:content-[attr(data-index)]",
                      isActive ? "text-gold-deep" : "text-muted",
                    )}
                  />
                  <span aria-hidden="true">{slide.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className={controlClass}
            >
              <ChevronLeft className="size-4.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next slide"
              className={controlClass}
            >
              <ChevronRight className="size-4.5" aria-hidden="true" />
            </button>
            {!reducedMotion ? (
              <button
                type="button"
                onClick={() => setUserPaused((paused) => !paused)}
                aria-label={userPaused ? "Play promotions slideshow" : "Pause promotions slideshow"}
                aria-pressed={userPaused}
                className={controlClass}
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
