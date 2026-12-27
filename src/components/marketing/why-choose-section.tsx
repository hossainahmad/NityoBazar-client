import { BadgePercent, Leaf, ShieldCheck, Truck, type LucideIcon } from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";

type Benefit = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const benefits: readonly Benefit[] = [
  {
    icon: Leaf,
    title: "Fresh & quality products",
    description:
      "Every item is listed by a local store we know, with clear units, live stock and honest pricing — so there are no surprises in your basket.",
  },
  {
    icon: BadgePercent,
    title: "Affordable prices",
    description:
      "Compare real prices across neighbourhood stores and spot active discounts before you add anything to your cart.",
  },
  {
    icon: Truck,
    title: "Fast home delivery",
    description:
      "Your basket is split neatly by store, so each order is picked fresh and sent straight to your door — with tracking at every step.",
  },
  {
    icon: ShieldCheck,
    title: "Secure payments",
    description:
      "Pay with cash on delivery or SSLCommerz. Every total is recalculated on our servers before you confirm, so what you see is what you pay.",
  },
];

/** “Why choose NityoBazar” — also exported for reuse on the Phase 4 homepage. */
export function WhyChooseSection() {
  return (
    <section
      id="why-nityobazar"
      aria-labelledby="why-nityobazar-heading"
      className="scroll-mt-28 border-y border-line bg-paper py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal>
          <SectionHeading
            eyebrow="Why NityoBazar"
            id="why-nityobazar-heading"
            title="A better way to fill your basket."
            description="We pair the warmth of your local bazar with the polish of modern online shopping — so every grocery run feels lighter."
          />
          <div className="mt-8 inline-flex max-w-sm items-start gap-3 rounded-2xl border border-line bg-cream px-4 py-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
              <ShieldCheck className="size-4.5" aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed text-muted">
              <span className="font-bold text-forest">Built for Bangladesh.</span> Prices in taka,
              delivery to your neighbourhood and support in your timezone.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {benefits.map(({ icon: Icon, title, description }, index) => (
            <Reveal key={title} delay={0.06 * index}>
              <article className="flex h-full flex-col border-t-2 border-forest/10 pt-6">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-leaf-soft text-forest">
                    <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold tracking-[0.08em] text-gold-deep">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold tracking-[-0.02em] text-forest">{title}</h3>
                <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">{description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
