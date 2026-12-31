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
    <div className="grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 xl:gap-16">
      <div>
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-leaf-soft px-3.5 py-1.5 text-overline uppercase text-leaf-deep">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-leaf" />
          Neighbourhood grocers, one basket
        </p>

        <h1 id="hero-heading" className="mt-5 text-display text-forest">
          Your everyday bazar, <span className="text-leaf-deep">made effortless.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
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

        <ul className="mt-9 grid max-w-xl gap-2.5 text-sm font-semibold text-forest sm:grid-cols-3">
          {trustPoints.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2.5 rounded-2xl border border-line/80 bg-paper/80 px-3 py-2.5 shadow-soft backdrop-blur"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-leaf-deep">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="text-xs leading-tight sm:text-[0.8125rem]">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-forest-deep shadow-lift ring-1 ring-forest/10">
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
            className="absolute inset-0 bg-gradient-to-t from-forest-deep/88 via-forest-deep/20 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 pb-12 sm:p-7 sm:pb-14">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-bold text-forest-deep">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Fresh &amp; local
              </span>
              <p className="mt-3 max-w-sm font-display text-2xl font-bold leading-tight text-cream sm:text-3xl">
                One basket. Every aisle.
              </p>
            </div>
            <Logo variant="mark" className="hidden h-14 w-auto shrink-0 sm:block" alt="" />
          </div>
        </div>

        <div className="relative z-10 -mt-7 mr-4 ml-auto flex w-[min(21rem,calc(100%-2rem))] items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 shadow-lift sm:mr-6 sm:gap-3.5 sm:p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
            <Truck className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted">
              Delivery note
            </span>
            <span className="mt-0.5 block text-sm font-bold leading-snug text-forest">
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
    <div className="grid items-center gap-10 lg:grid-cols-[0.96fr_1.04fr] lg:gap-12 xl:gap-16">
      <div className="relative order-2 lg:order-1">
        <div className="overflow-hidden rounded-[2rem] border border-line bg-paper shadow-lift">
          <div className="flex items-center justify-between px-5 py-3.5 text-xs font-semibold text-muted">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="size-2 rounded-full bg-leaf" />
              Morning crate
            </span>
            <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-bold text-leaf-deep">
              Farm fresh
            </span>
          </div>
          <div className="relative m-2 mt-0 aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-forest-deep">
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
            <p className="absolute inset-x-5 bottom-5 max-w-[16rem] font-display text-xl font-bold leading-snug text-cream sm:text-2xl">
              Farm-fresh picks, stocked by grocers near you.
            </p>
            <span className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-2xl bg-gold text-forest-deep shadow-soft">
              <Leaf className="size-5" aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="relative z-10 -mt-5 mr-4 ml-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-forest shadow-lift sm:mr-6">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
            <BadgePercent className="size-4" aria-hidden="true" />
          </span>
          <p>
            <span className="block text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted">
              Active offers
            </span>
            <span className="mt-0.5 block text-sm font-bold">
              Marked clearly on every product card
            </span>
          </p>
        </div>
      </div>

      <div className="order-1 lg:order-2">
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-leaf-soft px-3.5 py-1.5 text-overline uppercase text-leaf-deep">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-leaf" />
          Fresh produce · Local stores
        </p>

        <h2 className="mt-5 text-display text-forest">
          Fresh from your neighbourhood, <span className="text-leaf-deep">every morning.</span>
        </h2>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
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

        <ul className="mt-9 flex flex-wrap gap-2.5 text-sm font-semibold text-forest">
          <li className="inline-flex items-center gap-2 rounded-full border border-line/80 bg-paper/80 px-3.5 py-2 shadow-soft">
            <Leaf className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            Seasonal picks
          </li>
          <li className="inline-flex items-center gap-2 rounded-full border border-line/80 bg-paper/80 px-3.5 py-2 shadow-soft">
            <Store className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            Local grocers
          </li>
          <li className="inline-flex items-center gap-2 rounded-full border border-line/80 bg-paper/80 px-3.5 py-2 shadow-soft">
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
    <div className="relative overflow-hidden rounded-[2rem] bg-forest-deep px-6 py-10 text-cream shadow-lift sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-leaf/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-gold/15 blur-3xl"
      />

      <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/40 px-3.5 py-1.5 text-overline uppercase text-gold-soft">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
            Special offers · This week&apos;s saving
          </p>

          <h2 className="mt-5 text-display text-cream">
            Bigger baskets, <span className="text-gold">smaller bills.</span>
          </h2>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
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
              className="h-13 border border-cream/25 bg-cream/5 px-7 text-base text-cream shadow-none hover:border-cream/50 hover:bg-cream/15"
            >
              <Link href="/shop?category=fresh-fruits">Shop fresh fruit</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-cream/10 bg-cream p-5 text-forest shadow-lift sm:p-6">
          <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-gold-deep">
                Deal docket
              </p>
              <p className="mt-1.5 font-display text-xl font-bold leading-tight text-forest">
                Deals across the aisles
              </p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
              <BadgePercent className="size-5" aria-hidden="true" />
            </span>
          </div>

          <ul className="divide-y divide-line">
            {offerAisles.map(({ icon: Icon, label }, offerIndex) => (
              <li key={label} className="flex items-center gap-3 py-3.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-xs font-bold tabular-nums text-leaf-deep">
                  {String(offerIndex + 1).padStart(2, "0")}
                </span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-cream text-forest">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-forest">{label}</span>
                <ArrowRight className="ml-auto size-4 shrink-0 text-forest/40" aria-hidden="true" />
              </li>
            ))}
          </ul>

          <p className="mt-3 border-t border-line pt-3.5 text-xs leading-relaxed text-muted">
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
 * Three-slide promotional hero with bright, airy cards and pill controls.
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
    "inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-paper text-forest shadow-soft transition-colors hover:border-forest hover:bg-forest hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

  return (
    <section
      aria-label="Promotions"
      aria-roledescription="carousel"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={handleBlur}
      className="relative overflow-hidden border-b border-line bg-gradient-to-b from-cream via-cream to-leaf-soft/50 pb-10 pt-8 sm:pb-12 sm:pt-10 lg:pb-14 lg:pt-12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-4 size-80 rounded-full bg-leaf/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="container-page relative">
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

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-2xl border border-line bg-paper/80 px-3 py-3 shadow-soft backdrop-blur sm:px-4">
          <div
            className="flex flex-wrap items-center gap-1.5"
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
                    "inline-flex h-10 items-center gap-2 rounded-full px-2 pr-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:pr-3.5",
                    isActive
                      ? "bg-leaf-soft text-forest"
                      : "text-muted hover:bg-cream hover:text-forest",
                  )}
                >
                  <span
                    aria-hidden="true"
                    data-index={String(slideIndex + 1).padStart(2, "0")}
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-[0.6875rem] font-bold tabular-nums before:content-[attr(data-index)]",
                      isActive ? "bg-forest text-cream" : "bg-cream-deep text-muted",
                    )}
                  />
                  <span aria-hidden="true" className="hidden sm:inline">
                    {slide.label}
                  </span>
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
