import { ArrowRight, ShoppingBasket, Store, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";

type Step = {
  icon: LucideIcon;
  number: string;
  title: string;
  description: string;
};

const steps: readonly Step[] = [
  {
    icon: Store,
    number: "01",
    title: "Pick your stores",
    description:
      "Browse trusted local grocers, compare prices and see what is in stock right now.",
  },
  {
    icon: ShoppingBasket,
    number: "02",
    title: "Fill your basket",
    description:
      "Add fresh produce and everyday essentials from one or several stores in a single trip.",
  },
  {
    icon: Truck,
    number: "03",
    title: "We bring it home",
    description:
      "Pay securely online or on delivery, then follow every order from the shelf to your doorstep.",
  },
];

/** “How it works” dark brand band. */
export function HowItWorksSection() {
  return (
    <section aria-labelledby="how-it-works-heading" className="py-20 sm:py-24 lg:py-28">
      <div className="container-page">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-forest-deep px-6 py-12 text-cream shadow-lift sm:px-10 sm:py-14 lg:px-14 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full border border-cream/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-12 size-52 rounded-full border border-cream/10"
            />
            <div
              aria-hidden="true"
              className="surface-dots-light pointer-events-none absolute bottom-8 left-8 hidden size-28 opacity-50 lg:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-14 top-14 size-4 rounded-full bg-gold"
            />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <SectionHeading
                eyebrow="How it works"
                id="how-it-works-heading"
                tone="dark"
                title="From shelf to doorstep in three simple steps."
                description="No queues, no guesswork — just fresh groceries from stores near you."
              />
              <Button asChild variant="accent" size="lg" className="group w-fit shrink-0">
                <Link href="/shop">
                  Explore the shop
                  <ArrowRight
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </Button>
            </div>

            <ol className="relative mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-10">
              {steps.map(({ icon: Icon, number, title, description }, index) => (
                // The list item stays a direct child of <ol>; the motion wrapper lives inside it
                // so list semantics are preserved for assistive technology.
                <li key={number} className="h-full">
                  <Reveal delay={0.08 * index} className="h-full">
                    <div className="flex h-full flex-col border-t border-cream/15 pt-6">
                      <div className="flex items-center justify-between">
                        <span className="flex size-11 items-center justify-center rounded-xl bg-cream/8 text-gold">
                          <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        <span className="text-3xl font-extrabold tracking-[-0.03em] text-gold">
                          {number}
                        </span>
                      </div>
                      <h3 className="mt-5 text-xl font-bold tracking-[-0.02em] text-cream">{title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-cream/75">{description}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
