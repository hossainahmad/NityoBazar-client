import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/layout/site-footer";
import { siteConfig } from "@/lib/site-config";

describe("SiteFooter", () => {
  it("renders the brand lockup, description and legal line", () => {
    render(<SiteFooter />);

    const footer = screen.getByRole("contentinfo");
    const logo = within(footer).getByRole("img", { name: /NityoBazar/ });
    expect(decodeURIComponent(logo.getAttribute("src") ?? "")).toContain(
      "/brand/nityobazar-logo-light.png",
    );
    expect(within(footer).getByText(/one basket, one secure checkout/i)).toBeInTheDocument();
    expect(within(footer).getByText("© NityoBazar. All rights reserved.")).toBeInTheDocument();
  });

  it("groups all storefront links under the footer navigation", () => {
    render(<SiteFooter />);

    const nav = screen.getByRole("navigation", { name: "Footer" });
    const expected = [
      ["Home", "/"],
      ["Shop", "/shop"],
      ["Special offers", "/shop?discounted=1"],
      ["My cart", "/cart"],
      ["Log in", "/login"],
      ["Create account", "/register"],
    ] as const;

    for (const [label, href] of expected) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });

  it("renders placeholder contact channels as real mailto and tel links", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("link", { name: siteConfig.contact.supportEmail })).toHaveAttribute(
      "href",
      `mailto:${siteConfig.contact.supportEmail}`,
    );
    expect(screen.getByRole("link", { name: siteConfig.contact.phoneDisplay })).toHaveAttribute(
      "href",
      siteConfig.contact.phoneHref,
    );
    expect(screen.getByText(siteConfig.contact.address)).toBeInTheDocument();
    expect(screen.getByText(siteConfig.contact.hours)).toBeInTheDocument();
  });

  it("opens social profiles safely in a new tab", () => {
    render(<SiteFooter />);

    const list = screen.getByRole("list", { name: "NityoBazar on social media" });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(4);

    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveAccessibleName(/^NityoBazar on /);
    }

    expect(within(list).getByRole("link", { name: "NityoBazar on Facebook" })).toHaveAttribute(
      "href",
      siteConfig.social.facebook,
    );
  });
});
