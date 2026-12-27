import type { Metadata } from "next";

import { HomeHero } from "@/components/marketing/home-hero";
import { HowItWorksSection } from "@/components/marketing/how-it-works-section";
import { WhyChooseSection } from "@/components/marketing/why-choose-section";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} — ${siteConfig.tagline}` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

/**
 * Phase 2 brand-foundation home page. Phase 4 replaces this with the complete
 * data-driven homepage (three-slide hero, featured products, special offers,
 * categories, stores and testimonials backed by the API).
 */
export default function HomePage() {
  return (
    <>
      <HomeHero />
      <WhyChooseSection />
      <HowItWorksSection />
    </>
  );
}
