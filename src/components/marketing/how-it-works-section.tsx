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

/** “How it works” — three step cards on a bright paper band. */
export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="border-t border-line bg-paper py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page">
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="How it works"
              id="how-it-works-heading"
              title="From shelf to doorstep in three simple steps."
              description="No queues, no guesswork — just fresh groceries from stores near you."
            />
            <Button asChild size="lg" className="group w-fit shrink-0">
              <Link href="/shop">
                Explore the shop
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>

          <ol className="mt-12 grid gap-5 sm:grid-cols-3 sm:gap-6 lg:gap-7">
            {steps.map(({ icon: Icon, number, title, description }, index) => (
              // The list item stays a direct child of <ol>; the motion wrapper lives inside it
              // so list semantics are preserved for assistive technology.
              <li key={number} className="h-full">
                <Reveal delay={0.08 * index} className="h-full">
                  <div className="flex h-full flex-col rounded-2xl border border-line bg-cream/70 p-6 shadow-soft transition-shadow duration-200 hover:shadow-lift">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-leaf-soft text-leaf-deep">
                        <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-paper px-3 py-1 text-xs font-bold tabular-nums text-gold-deep shadow-soft">
                        {number}
                      </span>
                    </div>
                    <h3 className="mt-6 font-display text-xl font-bold tracking-[-0.01em] text-forest">
                      {title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">{description}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}
