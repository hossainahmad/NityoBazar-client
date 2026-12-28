import type { Metadata } from "next";

import { HomeHero } from "@/components/marketing/home-hero";
import { HowItWorksSection } from "@/components/marketing/how-it-works-section";
import { WhyChooseSection } from "@/components/marketing/why-choose-section";
import { CategoriesSection } from "@/features/home/categories-section";
import { FeaturedProductsSection } from "@/features/home/featured-products-section";
import { PopularStoresSection } from "@/features/home/popular-stores-section";
import { SpecialOffersSection } from "@/features/home/special-offers-section";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} — ${siteConfig.tagline}` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

/**
 * Public homepage: promotional slider, featured products, special offers,
 * trust benefits, category aisles, popular stores and how-it-works. Every data
 * section streams in independently so the shell always renders.
 */
export default function HomePage() {
  return (
    <>
      <HomeHero />
      <FeaturedProductsSection />
      <SpecialOffersSection />
      <WhyChooseSection />
      <CategoriesSection />
      <PopularStoresSection />
      <HowItWorksSection />
    </>
  );
}
