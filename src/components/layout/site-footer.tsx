import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import {
  FacebookIcon,
  InstagramIcon,
  XIcon,
  YouTubeIcon,
} from "@/components/brand/social-icons";
import { siteConfig } from "@/lib/site-config";

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Special offers", href: "/shop?discounted=1" },
  { label: "My cart", href: "/cart" },
  { label: "Log in", href: "/login" },
  { label: "Create account", href: "/register" },
] as const;

const socialLinks = [
  { label: "NityoBazar on X", href: siteConfig.social.x, Icon: XIcon },
  { label: "NityoBazar on Facebook", href: siteConfig.social.facebook, Icon: FacebookIcon },
  { label: "NityoBazar on Instagram", href: siteConfig.social.instagram, Icon: InstagramIcon },
  { label: "NityoBazar on YouTube", href: siteConfig.social.youtube, Icon: YouTubeIcon },
] as const;

const linkClass =
  "w-fit rounded-sm text-sm font-medium text-cream/80 transition-colors hover:text-cream focus-visible:outline-gold";

/** Public site footer: brand story, navigation, customer care and legal line. */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-forest-deep text-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full border border-cream/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-12 size-48 rounded-full border border-cream/10"
      />
      <div
        aria-hidden="true"
        className="surface-dots-light pointer-events-none absolute bottom-10 left-6 hidden h-32 w-40 opacity-60 lg:block"
      />

      <div className="container-page relative">
        <div className="grid gap-12 border-b border-cream/10 py-16 lg:grid-cols-[1.4fr_0.6fr_1fr] lg:gap-16 lg:py-20">
          {/* Brand */}
          <div className="flex max-w-md flex-col items-start gap-5">
            <Link
              href="/"
              aria-label="NityoBazar home"
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-forest-deep"
            >
              <Logo variant="light" className="h-12 w-auto" />
            </Link>
            <p className="text-[0.95rem] leading-relaxed text-cream/80">
              NityoBazar brings your neighbourhood grocery stores online — one basket, one secure
              checkout, and fresh essentials delivered to your door.
            </p>
            <ul className="flex items-center gap-2.5" aria-label="NityoBazar on social media">
              {socialLinks.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-cream/15 bg-cream/5 text-cream transition-colors hover:border-gold hover:bg-gold hover:text-forest-deep focus-visible:outline-gold"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <nav aria-label="Footer" className="flex flex-col gap-5">
            <h2 className="text-overline uppercase text-gold">Explore</h2>
            <ul className="flex flex-col gap-3">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Customer care */}
          <div className="flex flex-col gap-5">
            <h2 className="text-overline uppercase text-gold">Customer care</h2>
            <p className="max-w-sm text-sm leading-relaxed text-cream/75">
              Questions about an order, delivery or payment? Our team is here to help every day.
            </p>
            <ul className="flex flex-col gap-3.5 text-sm">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <a href={`mailto:${siteConfig.contact.supportEmail}`} className={linkClass}>
                  {siteConfig.contact.supportEmail}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <a href={siteConfig.contact.phoneHref} className={linkClass}>
                  {siteConfig.contact.phoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="text-cream/80">{siteConfig.contact.address}</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="text-cream/80">{siteConfig.contact.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 py-6 text-xs text-cream/70 sm:flex-row sm:items-center sm:justify-between">
          {/* Intentionally yearless: reading the clock during prerender is disallowed by Cache Components. */}
          <p>© NityoBazar. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Cash on Delivery</span>
            <span aria-hidden="true">·</span>
            <span>SSLCommerz secure payments</span>
            <span aria-hidden="true">·</span>
            <span>Made in Bangladesh</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
