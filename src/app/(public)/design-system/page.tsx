import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  Globe,
  Info,
  Mail,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { contrastRatio, formatContrastRatio } from "@/lib/contrast";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Design system",
  description:
    "Internal NityoBazar style guide: brand assets, colour tokens, typography, spacing, components and motion rules.",
  robots: { index: false, follow: false },
};

/* -------------------------------------------------------------------------- */
/* Reference data                                                             */
/* -------------------------------------------------------------------------- */

type Swatch = {
  token: string;
  hex: string;
  role: string;
  /** Text/background pair checked for WCAG contrast, using this colour as foreground. */
  contrast?: { bg: string; bgLabel: string; min?: "text" | "large" };
  /** Show a light border on the colour chip because the fill is very pale. */
  pale?: boolean;
};

type PaletteGroup = {
  title: string;
  description: string;
  swatches: Swatch[];
};

const CREAM = "#F7F8F4";
const PAPER = "#FFFFFF";
const FOREST_DEEP = "#052E1F";

// Raw hexes exist only in this reference table so the guide can render colour
// chips. Application code must use the semantic Tailwind tokens from globals.css.
const palette: PaletteGroup[] = [
  {
    title: "Surfaces",
    description: "Page canvas, secondary canvas and raised paper surfaces.",
    swatches: [
      { token: "cream", hex: CREAM, role: "Page canvas", pale: true },
      { token: "cream-deep", hex: "#E9F0EA", role: "Secondary canvas · inset rows", pale: true },
      { token: "paper", hex: PAPER, role: "Cards, sheets and popovers", pale: true },
    ],
  },
  {
    title: "Brand greens",
    description: "Evergreen anchors the identity; leaf adds fresh, non-text accents.",
    swatches: [
      {
        token: "forest",
        hex: "#0B6B45",
        role: "Primary actions, headings, focus",
        contrast: { bg: CREAM, bgLabel: "cream" },
      },
      {
        token: "forest-dark",
        hex: "#075234",
        role: "Primary hover · text on leaf-soft",
        contrast: { bg: "#ECF8E7", bgLabel: "leaf-soft" },
      },
      {
        token: "forest-deep",
        hex: FOREST_DEEP,
        role: "Dark bands, footer, hero panel",
        contrast: { bg: CREAM, bgLabel: "cream" },
      },
      {
        token: "forest-soft",
        hex: "#E5F2EA",
        role: "Quiet green tint",
        pale: true,
      },
      {
        token: "leaf",
        hex: "#43A047",
        role: "Illustration and decorative fills only",
      },
      {
        token: "leaf-deep",
        hex: "#2B7A22",
        role: "Fresh-green text and links",
        contrast: { bg: CREAM, bgLabel: "cream" },
      },
      {
        token: "leaf-soft",
        hex: "#ECF8E7",
        role: "Icon tiles, active nav row",
        pale: true,
      },
    ],
  },
  {
    title: "Warm orange",
    description: "Used sparingly for highlights, the accent CTA and focus rings.",
    swatches: [
      {
        token: "gold",
        hex: "#F97316",
        role: "Accent button, focus ring, highlights",
      },
      {
        token: "gold-deep",
        hex: "#C2410C",
        role: "Eyebrows and orange text on light",
        contrast: { bg: CREAM, bgLabel: "cream" },
      },
      {
        token: "gold-soft",
        hex: "#FFF1E5",
        role: "Orange tint background",
        pale: true,
      },
    ],
  },
  {
    title: "Text & lines",
    description: "Neutral greens tuned for comfortable reading on ivory and paper.",
    swatches: [
      { token: "ink", hex: "#12241B", role: "Body copy", contrast: { bg: CREAM, bgLabel: "cream" } },
      {
        token: "muted",
        hex: "#4C6156",
        role: "Supporting copy",
        contrast: { bg: CREAM, bgLabel: "cream" },
      },
      { token: "line", hex: "#DDE7DF", role: "Hairline borders and dividers", pale: true },
      { token: "line-strong", hex: "#C5D4CA", role: "Input borders, stronger edges", pale: true },
    ],
  },
  {
    title: "Status",
    description: "Reserved for feedback. Each has a deep text tone and a soft background.",
    swatches: [
      {
        token: "danger",
        hex: "#B42318",
        role: "Errors, destructive actions",
        contrast: { bg: PAPER, bgLabel: "paper" },
      },
      {
        token: "danger-soft",
        hex: "#FDECEB",
        role: "Error background",
        pale: true,
      },
      {
        token: "success",
        hex: "#147A44",
        role: "Success messages",
        contrast: { bg: PAPER, bgLabel: "paper" },
      },
      {
        token: "success-soft",
        hex: "#E6F6EC",
        role: "Success background",
        pale: true,
      },
      {
        token: "warning",
        hex: "#96560A",
        role: "Warnings, pending states",
        contrast: { bg: PAPER, bgLabel: "paper" },
      },
      {
        token: "warning-soft",
        hex: "#FFF3DD",
        role: "Warning background",
        pale: true,
      },
    ],
  },
];

/** Key foreground/background pairings checked by the automated contrast test. */
const contrastPairs = [
  {
    label: "Body on canvas",
    foreground: "#12241B",
    foregroundToken: "ink",
    background: CREAM,
    backgroundToken: "cream",
  },
  {
    label: "Body on card",
    foreground: "#12241B",
    foregroundToken: "ink",
    background: PAPER,
    backgroundToken: "paper",
  },
  {
    label: "Supporting copy",
    foreground: "#4C6156",
    foregroundToken: "muted",
    background: CREAM,
    backgroundToken: "cream",
  },
  {
    label: "Headings & links",
    foreground: "#0B6B45",
    foregroundToken: "forest",
    background: CREAM,
    backgroundToken: "cream",
  },
  {
    label: "Primary button",
    foreground: "#F7F8F4",
    foregroundToken: "cream",
    background: "#0B6B45",
    backgroundToken: "forest",
  },
  {
    label: "Dark band text",
    foreground: "#F7F8F4",
    foregroundToken: "cream",
    background: FOREST_DEEP,
    backgroundToken: "forest-deep",
  },
  {
    label: "Fresh-green text",
    foreground: "#2B7A22",
    foregroundToken: "leaf-deep",
    background: CREAM,
    backgroundToken: "cream",
  },
  {
    label: "Orange text",
    foreground: "#C2410C",
    foregroundToken: "gold-deep",
    background: CREAM,
    backgroundToken: "cream",
  },
  {
    label: "Accent button",
    foreground: "#052E1F",
    foregroundToken: "forest-deep",
    background: "#F97316",
    backgroundToken: "gold",
  },
  {
    label: "Danger text",
    foreground: "#B42318",
    foregroundToken: "danger",
    background: PAPER,
    backgroundToken: "paper",
  },
  {
    label: "Success text",
    foreground: "#147A44",
    foregroundToken: "success",
    background: PAPER,
    backgroundToken: "paper",
  },
  {
    label: "Warning text",
    foreground: "#96560A",
    foregroundToken: "warning",
    background: PAPER,
    backgroundToken: "paper",
  },
] as const;

const typeSpecimens = [
  {
    name: "Display",
    className: "text-display",
    meta: "text-display · 800 · clamp(2.65rem → 4.75rem) · -0.04em",
    sample: "Your everyday bazar, made effortless.",
  },
  {
    name: "Title",
    className: "text-title",
    meta: "text-title · 800 · clamp(1.9rem → 3rem) · -0.035em",
    sample: "Fill your basket from stores you trust.",
  },
  {
    name: "Heading",
    className: "text-heading",
    meta: "text-heading · 700 · clamp(1.35rem → 1.8rem) · -0.02em",
    sample: "Fresh produce, delivered to your door.",
  },
  {
    name: "Overline",
    className: "text-overline uppercase text-gold-deep",
    meta: "text-overline · 700 · 0.75rem · 0.08em tracking · uppercase",
    sample: "Why NityoBazar",
  },
] as const;

const radiusSamples = [
  { label: "rounded-xl", className: "rounded-xl", px: "12px" },
  { label: "rounded-2xl", className: "rounded-2xl", px: "16px" },
  { label: "rounded-[2rem]", className: "rounded-[2rem]", px: "32px" },
  { label: "rounded-full", className: "rounded-full", px: "pill" },
] as const;

const spacingSamples = [
  { token: "1", px: "4px", width: "w-1" },
  { token: "2", px: "8px", width: "w-2" },
  { token: "3", px: "12px", width: "w-3" },
  { token: "4", px: "16px", width: "w-4" },
  { token: "6", px: "24px", width: "w-6" },
  { token: "8", px: "32px", width: "w-8" },
  { token: "12", px: "48px", width: "w-12" },
  { token: "16", px: "64px", width: "w-16" },
] as const;

const buttonVariants = ["primary", "secondary", "accent", "outline", "ghost"] as const;
const badgeVariants: NonNullable<BadgeProps["variant"]>[] = [
  "default",
  "leaf",
  "gold",
  "outline",
  "muted",
  "success",
  "warning",
  "danger",
  "solid",
];

/* -------------------------------------------------------------------------- */
/* Small layout helpers                                                       */
/* -------------------------------------------------------------------------- */

function Section({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-28">
      <div className="max-w-2xl">
        <p className="text-overline uppercase text-gold-deep">{eyebrow}</p>
        <h2 id={`${id}-heading`} className="mt-3 text-heading text-forest">
          {title}
        </h2>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{description}</p>
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-paper p-6 shadow-soft sm:p-7", className)}>
      {children}
    </div>
  );
}

function PanelLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-overline uppercase text-muted">
      {children}
    </p>
  );
}

function SpecimenLabel({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold text-gold-deep">{children}</p>;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

const sectionLinks = [
  { id: "brand", label: "Brand" },
  { id: "colour", label: "Colour" },
  { id: "typography", label: "Typography" },
  { id: "layout", label: "Layout" },
  { id: "buttons", label: "Buttons" },
  { id: "badges", label: "Badges" },
  { id: "forms", label: "Forms" },
  { id: "cards", label: "Cards" },
  { id: "feedback", label: "Feedback" },
  { id: "motion", label: "Motion & access" },
] as const;

export default function DesignSystemPage() {
  const pageContrast = formatContrastRatio(contrastRatio("#12241B", CREAM));

  return (
    <div className="pb-24">
      {/* Page intro */}
      <header className="relative overflow-hidden border-b border-line bg-paper">
        <div
          aria-hidden="true"
          className="surface-dots pointer-events-none absolute -right-6 top-8 hidden h-40 w-56 opacity-50 lg:block"
        />
        <div className="container-page relative py-14 sm:py-18">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="gold">Internal style guide</Badge>
            <Badge variant="outline">v0.1 · Phase 2</Badge>
            <Badge variant="muted">noindex</Badge>
          </div>
          <h1 className="mt-6 max-w-3xl text-title text-forest">
            The NityoBazar design language.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            One bright, practical system for a grocery marketplace: evergreen greens, soft ivory
            and a vivid orange accent, with friendly rounded shapes and honest, legible type.
            Every component below is the same code the storefront uses.
          </p>
          <p className="mt-4 text-sm text-muted">
            Tokens live in <code className="rounded-md bg-cream px-1.5 py-0.5 font-mono text-xs text-forest">src/app/globals.css</code>{" "}
            and are consumed through Tailwind utilities such as{" "}
            <code className="rounded-md bg-cream px-1.5 py-0.5 font-mono text-xs text-forest">bg-forest</code>{" "}
            and{" "}
            <code className="rounded-md bg-cream px-1.5 py-0.5 font-mono text-xs text-forest">text-muted</code>.
            Body copy on the canvas measures {pageContrast}.
          </p>
          <nav aria-label="Design system sections" className="mt-8 flex flex-wrap gap-2">
            {sectionLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="rounded-full border border-line bg-cream px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:border-forest/25 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="container-page flex flex-col gap-20 py-16 sm:gap-24 sm:py-20">
        {/* 1. Brand */}
        <Section
          id="brand"
          eyebrow="01 · Brand"
          title="One approved logo, three prepared variants."
          description="The supplied artwork is never redrawn or replaced in code. All files are generated deterministically from brand/source/nityobazar-logo-original.png by npm run brand:assets."
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="overflow-hidden rounded-2xl border border-line shadow-soft">
              <div className="flex h-44 items-center justify-center bg-cream px-8">
                <Logo variant="full" className="h-14 w-auto" />
              </div>
              <div className="border-t border-line bg-paper px-5 py-4">
                <p className="text-sm font-bold text-forest">Primary · light surfaces</p>
                <p className="mt-1 font-mono text-xs text-muted">
                  /brand/nityobazar-logo.png
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Navbar, auth shell and print. Use the full lockup whenever space allows.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-line shadow-soft">
              <div className="flex h-44 items-center justify-center bg-forest-deep px-8">
                <Logo variant="light" className="h-14 w-auto" />
              </div>
              <div className="border-t border-line bg-paper px-5 py-4">
                <p className="text-sm font-bold text-forest">Reversed · dark surfaces</p>
                <p className="mt-1 font-mono text-xs text-muted">
                  /brand/nityobazar-logo-light.png
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Footer and forest panels. A pixel-faithful recolour of the source artwork.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-line shadow-soft">
              <div className="flex h-44 items-center justify-center gap-6 bg-paper px-8">
                <span className="flex size-24 items-center justify-center rounded-[1.5rem] bg-cream">
                  <Logo variant="mark" className="h-14 w-auto" alt="" />
                </span>
                <span className="flex size-16 items-center justify-center rounded-2xl bg-forest-deep">
                  <Logo variant="mark" className="h-9 w-auto" alt="" />
                </span>
              </div>
              <div className="border-t border-line bg-paper px-5 py-4">
                <p className="text-sm font-bold text-forest">Mark · compact spaces</p>
                <p className="mt-1 font-mono text-xs text-muted">/brand/nityobazar-mark.png</p>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Loading state, illustration and app icons. Never stretch or recolour it.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-leaf/25 bg-leaf-soft/60 px-5 py-4 text-sm leading-relaxed text-forest sm:flex-row sm:items-center">
            <Info className="size-4.5 shrink-0 text-leaf-deep" aria-hidden="true" />
            <p>
              Clear space equals the height of the leaf mark on every side. Minimum digital
              lockup height is 32px; below that, switch to the mark. Keep evergreen, ivory and
              orange as the surrounding palette — never place the logo on busy photography.
            </p>
          </div>
        </Section>

        {/* 2. Colour */}
        <Section
          id="colour"
          eyebrow="02 · Colour"
          title="Semantic tokens, checked for contrast."
          description="Brand anchors: Evergreen #0B6B45, Leaf #43A047, Vivid Orange #F97316 and Soft Ivory #F7F8F4. Components only reference semantic token names, so the palette can evolve in one place."
        >
          <div className="flex flex-col gap-8">
            {palette.map((group) => (
              <div key={group.title}>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <h3 className="text-base font-bold text-forest">{group.title}</h3>
                  <p className="text-sm text-muted">{group.description}</p>
                </div>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.swatches.map((swatch) => {
                    const ratio = swatch.contrast
                      ? contrastRatio(swatch.hex, swatch.contrast.bg)
                      : null;
                    const pass = ratio !== null && ratio >= 4.5;

                    return (
                      <li
                        key={swatch.token}
                        className="overflow-hidden rounded-2xl border border-line bg-paper shadow-soft"
                      >
                        <div
                          className={cn(
                            "h-20 border-b",
                            swatch.pale ? "border-line" : "border-transparent",
                          )}
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="px-4 py-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-mono text-sm font-bold text-forest">
                              {swatch.token}
                            </p>
                            <p className="font-mono text-xs uppercase text-muted">{swatch.hex}</p>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-muted">{swatch.role}</p>
                          {swatch.contrast && ratio !== null ? (
                            <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-forest">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "size-2 rounded-full",
                                  pass ? "bg-success" : "bg-danger",
                                )}
                              />
                              {formatContrastRatio(ratio)} on {swatch.contrast.bgLabel}
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-paper shadow-soft">
            <div className="flex flex-col gap-1 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-base font-bold text-forest">Approved text pairings</h3>
              <p className="text-xs text-muted">
                WCAG 2.1 AA needs ≥ 4.5:1 for normal text. Enforced automatically in the unit
                suite.
              </p>
            </div>
            {/* Focusable scroll region so keyboard users can pan the table on narrow screens. */}
            <div
              role="region"
              aria-label="Approved text pairings"
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest"
            >
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="bg-cream/70 text-xs uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Use</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Foreground</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Background</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">Ratio</th>
                  </tr>
                </thead>
                <tbody>
                  {contrastPairs.map((pair) => {
                    const ratio = contrastRatio(pair.foreground, pair.background);
                    return (
                      <tr key={pair.label} className="border-t border-line">
                        <td className="px-5 py-3 font-medium text-ink">{pair.label}</td>
                        <td className="px-5 py-3 font-mono text-xs text-muted">
                          {pair.foregroundToken} {pair.foreground}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-muted">
                          {pair.backgroundToken} {pair.background}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-forest">
                            {formatContrastRatio(ratio)}
                            <Check className="size-3.5 text-success" aria-label="Passes AA" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Section>

        {/* 3. Typography */}
        <Section
          id="typography"
          eyebrow="03 · Typography"
          title="Plus Jakarta Sans, set with confidence."
          description="A single geometric-humanist family across weights 400–800, loaded through next/font with display swap. Tight tracking on large headings, relaxed leading in body copy and a hard cap near 65 characters per line."
        >
          <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-paper shadow-soft">
              {typeSpecimens.map((specimen) => (
                <div key={specimen.name} className="px-6 py-6 sm:px-8">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      {specimen.name}
                    </p>
                    <p className="font-mono text-[0.6875rem] text-muted">{specimen.meta}</p>
                  </div>
                  <p className={cn("mt-3 text-forest", specimen.className)}>{specimen.sample}</p>
                </div>
              ))}
              <div className="grid gap-6 px-6 py-6 sm:grid-cols-2 sm:px-8">
                <div>
                  <SpecimenLabel>Body · 16–18px · 1.65</SpecimenLabel>
                  <p className="mt-2 max-w-prose text-base leading-relaxed text-muted">
                    Fresh vegetables, pantry staples and household essentials from neighbourhood
                    stores — picked with care and delivered to your door.
                  </p>
                </div>
                <div>
                  <SpecimenLabel>Small · 14px · 1.6</SpecimenLabel>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Free delivery applies to each store order over ৳1,500. Delivery charges are
                    always recalculated on the server before you confirm.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <Panel>
                <PanelLabel>Family</PanelLabel>
                <p className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-forest">
                  Plus Jakarta Sans
                </p>
                <p className="mt-1 font-mono text-xs text-muted">
                  --font-plus-jakarta · 400 / 500 / 600 / 700 / 800
                </p>
                <Separator className="my-5" />
                <PanelLabel>Scale</PanelLabel>
                <ul className="mt-3 flex flex-col gap-2.5 text-sm text-muted">
                  <li className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-forest">text-display</span>
                    <span>Hero headline · one per page</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-forest">text-title</span>
                    <span>Section & page titles</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-forest">text-heading</span>
                    <span>Sub-sections, empty states</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-forest">text-overline</span>
                    <span>Eyebrows · uppercase</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-forest">text-base / sm</span>
                    <span>Body and supporting copy</span>
                  </li>
                </ul>
              </Panel>
              <div className="rounded-2xl border border-gold/40 bg-gold-soft px-5 py-4">
                <p className="flex items-center gap-2 text-sm font-bold text-gold-deep">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Section eyebrows
                </p>
                <p className="mt-2 text-sm leading-relaxed text-gold-deep">
                  On light surfaces always use <code className="font-mono text-xs">gold-deep</code>{" "}
                  (#C2410C) for eyebrow text — never <code className="font-mono text-xs">gold</code>{" "}
                  itself, which is reserved for fills and for text on deep forest surfaces.
                </p>
              </div>
            </div>
          </div>
        </Section>

        {/* 4. Layout */}
        <Section
          id="layout"
          eyebrow="04 · Layout"
          title="A 4px rhythm, soft radii and quiet elevation."
          description="Spacing follows Tailwind's 4px base scale. The page container caps at 76rem (1216px) with 20 → 32px gutters. Depth comes from hairline borders plus two green-tinted shadows."
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <Panel>
              <PanelLabel>Container & rhythm</PanelLabel>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <code className="rounded bg-cream px-1 py-0.5 font-mono text-xs text-forest">.container-page</code>{" "}
                = <span className="font-semibold text-forest">max-w-content (76rem)</span>, gutters{" "}
                <span className="font-mono text-xs">px-5 sm:px-6 lg:px-8</span>.
              </p>
              <Separator className="my-5" />
              <ul className="flex flex-col gap-3">
                {spacingSamples.map((step) => (
                  <li key={step.token} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-mono font-semibold text-forest">{step.token}</span>
                    <span className="w-14 text-muted">{step.px}</span>
                    <span className={cn("h-2.5 rounded-full bg-leaf", step.width)} aria-hidden="true" />
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs leading-relaxed text-muted">
                Section padding: <span className="font-mono">py-20 sm:py-24 lg:py-28</span>. Card
                padding: 24px. Form controls: 44px tall for comfortable touch targets.
              </p>
            </Panel>

            <Panel>
              <PanelLabel>Radii</PanelLabel>
              <div className="mt-4 grid grid-cols-2 gap-4">
                {radiusSamples.map((radius) => (
                  <div key={radius.label} className="flex flex-col items-center gap-2 text-center">
                    <div
                      className={cn(
                        "flex size-20 items-center justify-center border-2 border-forest/25 bg-leaf-soft text-xs font-bold text-forest",
                        radius.className,
                      )}
                    >
                      {radius.px}
                    </div>
                    <span className="font-mono text-[0.6875rem] text-muted">{radius.label}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-muted">
                Inputs use <span className="font-mono">rounded-xl</span>; cards use{" "}
                <span className="font-mono">rounded-2xl</span>; hero panels go up to{" "}
                <span className="font-mono">rounded-[2rem]</span>. Buttons, badges and chips are
                fully rounded pills.
              </p>
            </Panel>

            <Panel>
              <PanelLabel>Elevation</PanelLabel>
              <div className="mt-4 flex flex-col gap-5">
                <div>
                  <div className="flex h-20 items-center justify-center rounded-2xl border border-line bg-paper text-sm font-semibold text-forest shadow-soft">
                    shadow-soft
                  </div>
                  <p className="mt-2 text-xs text-muted">Resting cards, inputs on focus, panels.</p>
                </div>
                <div>
                  <div className="flex h-20 items-center justify-center rounded-2xl border border-line bg-paper text-sm font-semibold text-forest shadow-lift">
                    shadow-lift
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Floating callouts, popovers, sheets and hero panels.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <span className="size-8 rounded-full border border-forest/25" />
                <span className="h-8 w-px bg-line-strong" />
                <span className="flex h-8 items-center rounded-xl border border-forest/25 bg-leaf-soft px-3 text-xs font-semibold text-forest">
                  leaf-soft
                </span>
                <span className="flex h-8 items-center rounded-xl bg-forest px-3 text-xs font-semibold text-cream">
                  forest
                </span>
              </div>
            </Panel>
          </div>
        </Section>

        {/* 5. Buttons */}
        <Section
          id="buttons"
          eyebrow="05 · Buttons"
          title="One button, every action."
          description="All CTAs use the same pill-shaped Button component with CVA variants, 44px default height, visible focus rings and a built-in loading state. Primary is evergreen; accent orange is reserved for the single strongest action in a dark band or offer."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <PanelLabel>Variants</PanelLabel>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {buttonVariants.map((variant) => (
                  <Button key={variant} variant={variant} className="capitalize">
                    {variant}
                  </Button>
                ))}
                <Button variant="destructive">Destructive</Button>
              </div>
              <Separator className="my-6" />
              <PanelLabel>Sizes</PanelLabel>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
                <Button size="icon" aria-label="Icon button example">
                  <ShieldCheck aria-hidden="true" />
                </Button>
                <Button variant="link">
                  Link style
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
              <Separator className="my-6" />
              <PanelLabel>With icons</PanelLabel>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button>
                  <Package aria-hidden="true" />
                  Track order
                </Button>
                <Button variant="secondary">
                  <Mail aria-hidden="true" />
                  Contact support
                </Button>
                <Button variant="accent">
                  <Truck aria-hidden="true" />
                  Explore the shop
                </Button>
              </div>
            </Panel>

            <div className="flex flex-col gap-5">
              <Panel>
                <PanelLabel>States</PanelLabel>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button loading>Saving changes</Button>
                  <Button variant="secondary" disabled>
                    Disabled
                  </Button>
                  <Button variant="outline" aria-pressed="true" className="bg-leaf-soft">
                    Pressed / active
                  </Button>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  A loading button is disabled and sets{" "}
                  <code className="font-mono">aria-busy</code> while the spinner replaces the
                  leading icon. Minimum touch target is 36px for compact icon buttons, 44px
                  elsewhere.
                </p>
              </Panel>

              <div className="relative overflow-hidden rounded-2xl bg-forest-deep px-6 py-7 text-cream shadow-lift">
                <div
                  aria-hidden="true"
                  className="surface-dots-light pointer-events-none absolute right-4 top-4 size-20 opacity-60"
                />
                <p className="text-overline uppercase text-gold">On dark surfaces</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button variant="accent">Accent CTA</Button>
                  <Button
                    variant="outline"
                    className="border-cream/30 text-cream hover:bg-cream/10"
                  >
                    Outline on dark
                  </Button>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-cream/75">
                  Focus rings switch to gold automatically; never place a default outline button
                  on forest without restyling its border and label.
                </p>
              </div>
            </div>
          </div>
        </Section>

        {/* 6. Badges */}
        <Section
          id="badges"
          eyebrow="06 · Badges"
          title="Small labels with clear meaning."
          description="Pills communicate order status, discounts and eyebrows. Every variant pairs a soft background with a deep text tone so status is never carried by hue alone — always include a word."
        >
          <Panel>
            <div className="flex flex-wrap items-center gap-2.5">
              {badgeVariants.map((variant) => (
                <Badge key={variant} variant={variant} className="capitalize">
                  {variant}
                </Badge>
              ))}
            </div>
            <Separator className="my-6" />
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="gold">Save 20%</Badge>
              <Badge variant="success">
                <Check aria-hidden="true" />
                Paid
              </Badge>
              <Badge variant="warning">
                <Clock3 aria-hidden="true" />
                Pending
              </Badge>
              <Badge variant="danger">Cancelled</Badge>
              <Badge variant="leaf">In stock</Badge>
              <Badge variant="solid">Delivered</Badge>
            </div>
          </Panel>
        </Section>

        {/* 7. Forms */}
        <Section
          id="forms"
          eyebrow="07 · Forms"
          title="Calm, clearly labelled inputs."
          description="Labels sit above controls and are always associated. Inputs are 44px tall with a paper background, a strong hairline border and an unmistakable forest focus ring. Error text is paired with aria-invalid and an icon."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <PanelLabel>Default</PanelLabel>
              <div className="mt-5 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-name">Full name</Label>
                  <Input id="ds-name" placeholder="e.g. Ayesha Rahman" autoComplete="off" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-phone">Phone number</Label>
                  <Input
                    id="ds-phone"
                    type="tel"
                    placeholder="+880 1XXX-XXXXXX"
                    aria-describedby="ds-phone-hint"
                  />
                  <p id="ds-phone-hint" className="text-xs leading-relaxed text-muted">
                    Used only for delivery updates on the day of your order.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-address">Delivery address</Label>
                  <Textarea
                    id="ds-address"
                    placeholder="House, road, area and city"
                    rows={3}
                  />
                </div>
              </div>
            </Panel>

            <Panel>
              <PanelLabel>States</PanelLabel>
              <div className="mt-5 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-email">Email address</Label>
                  <Input
                    id="ds-email"
                    type="email"
                    defaultValue="ayesha@example"
                    aria-invalid="true"
                    aria-describedby="ds-email-error"
                    className="border-danger"
                  />
                  <p
                    id="ds-email-error"
                    className="flex items-center gap-1.5 text-xs font-semibold text-danger"
                  >
                    <Info className="size-3.5" aria-hidden="true" />
                    Enter a complete email address, such as name@example.com.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-disabled">Store category</Label>
                  <Input id="ds-disabled" defaultValue="Grocery" disabled />
                  <p className="text-xs text-muted">
                    Disabled until a store is assigned by an administrator.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-search">Search</Label>
                  <Input id="ds-search" type="search" placeholder="Search products or stores" />
                </div>
                <p className="flex items-start gap-2 rounded-xl border border-line bg-cream px-3.5 py-3 text-xs leading-relaxed text-muted">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-leaf-deep" aria-hidden="true" />
                  Placeholder text is a hint, never a label. Use React Hook Form with Zod schemas
                  shared with the API for every real form.
                </p>
              </div>
            </Panel>
          </div>
        </Section>

        {/* 8. Cards */}
        <Section
          id="cards"
          eyebrow="08 · Cards"
          title="Paper cards on a cream canvas."
          description="Cards group related information with a 16px radius, a hairline border, paper fill and soft shadow. Headers, content and footers share consistent padding so real product, store and order cards slot straight in."
        >
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="mb-2 flex items-center justify-between">
                  <Badge variant="leaf">Component</Badge>
                  <span className="text-xs font-semibold text-muted">01</span>
                </div>
                <CardTitle>Standard card</CardTitle>
                <CardDescription>
                  CardHeader, CardContent and CardFooter compose in any order.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted">
                  Use for store summaries, dashboard panels and grouped settings. Keep one
                  primary action per card.
                </p>
              </CardContent>
              <CardFooter>
                <Button size="sm">Primary</Button>
                <Button size="sm" variant="ghost">
                  Secondary
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-leaf-soft text-forest">
                    <Globe className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="mt-5 text-overline uppercase text-muted">Pattern · not live data</p>
                <p className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-forest">
                  Stat card
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Dashboard KPIs reuse this tile with real aggregation results in Phases 6–7.
                  Never show invented numbers.
                </p>
              </CardContent>
            </Card>

            <Card className="flex flex-col bg-forest-deep text-cream">
              <CardContent className="flex flex-1 flex-col pt-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-cream/10 text-gold">
                  <Truck className="size-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <p className="mt-5 text-overline uppercase text-gold">Delivery rule</p>
                <p className="mt-1.5 text-xl font-bold tracking-[-0.02em] text-cream">
                  ৳60 per store · free over ৳1,500
                </p>
                <p className="mt-2 text-sm leading-relaxed text-cream/75">
                  Dark cards invert the palette: cream text, gold accents, translucent cream
                  borders.
                </p>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* 9. Feedback */}
        <Section
          id="feedback"
          eyebrow="09 · Feedback"
          title="Loading, empty and structural states."
          description="Every wait shows a shaped skeleton, never a blank screen or spinner-only page. Empty states explain what is missing, why, and offer the next step."
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <Panel>
              <PanelLabel>Skeleton · card loading</PanelLabel>
              <div className="mt-4 rounded-2xl border border-line p-4" aria-hidden="true">
                <Skeleton className="h-36 w-full rounded-xl" />
                <Skeleton className="mt-4 h-4 w-3/4" />
                <Skeleton className="mt-2.5 h-3.5 w-full" />
                <Skeleton className="mt-2 h-3.5 w-2/3" />
                <div className="mt-5 flex items-center justify-between gap-4">
                  <Skeleton className="h-6 w-20 rounded-lg" />
                  <Skeleton className="size-11 rounded-xl" />
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Skeletons mirror the final layout so content does not jump when data arrives.
              </p>
            </Panel>

            <Panel className="flex flex-col">
              <PanelLabel>Empty state · light</PanelLabel>
              <div className="flex flex-1 items-center py-6">
                <EmptyState
                  icon={Package}
                  eyebrow="Example only"
                  title="No orders yet"
                  description="When you place your first order, it will appear here with live status and delivery updates."
                />
              </div>
            </Panel>

            <div className="flex flex-col gap-5">
              <div className="overflow-hidden rounded-2xl bg-forest-deep shadow-lift">
                <div className="px-6 py-8">
                  <EmptyState
                    icon={ShieldCheck}
                    tone="dark"
                    title="Nothing to approve"
                    description="New store manager applications will appear here for review."
                  />
                </div>
              </div>
              <Panel>
                <PanelLabel>Avatars & separators</PanelLabel>
                <div className="mt-4 flex items-center gap-3">
                  <Avatar className="size-11">
                    <AvatarFallback>AR</AvatarFallback>
                  </Avatar>
                  <div className="flex -space-x-2">
                    <Avatar className="size-9 ring-2 ring-paper">
                      <AvatarFallback className="bg-leaf-deep text-[0.65rem]">NB</AvatarFallback>
                    </Avatar>
                    <Avatar className="size-9 ring-2 ring-paper">
                      <AvatarFallback className="bg-gold text-[0.65rem] text-forest-deep">
                        SK
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <span className="text-xs text-muted">Initials only; photos load from Cloudinary.</span>
                </div>
                <Separator className="my-5" />
                <div className="flex h-10 items-center gap-4 text-xs text-muted">
                  <span>Horizontal divider above</span>
                  <Separator orientation="vertical" className="h-5" />
                  <span>Vertical divider</span>
                </div>
              </Panel>
            </div>
          </div>
        </Section>

        {/* 10. Motion & accessibility */}
        <Section
          id="motion"
          eyebrow="10 · Motion & access"
          title="Motion that settles, access that holds."
          description="Animation confirms an action and then gets out of the way. Everything meaningful still works with JavaScript motion disabled and with prefers-reduced-motion enabled."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <PanelLabel>Motion principles</PanelLabel>
              <ul className="mt-4 flex flex-col gap-3.5 text-sm leading-relaxed text-muted">
                <li className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-forest">Entrances:</span> fade + 18–20px
                    rise, 0.55–0.65s, easing{" "}
                    <code className="font-mono text-xs">cubic-bezier(0.22, 1, 0.36, 1)</code>,
                    triggered once at 15% visibility.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-forest">Feedback:</span> 150–200ms colour
                    and shadow transitions; buttons nudge 1px on press; trailing arrows shift
                    2px on hover.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-forest">Overlays:</span> Radix state
                    animations for sheets (360ms slide) and popovers (160ms fade + scale).
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-forest">Never:</span> parallax, marquees,
                    bouncing CTAs or looping attention-grabbers (hero promotions pause on
                    interaction and disable autoplay under reduced motion).
                  </span>
                </li>
              </ul>
            </Panel>

            <Panel>
              <PanelLabel>Accessibility checklist</PanelLabel>
              <ul className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-muted">
                {[
                  "Skip link is the first focusable element on every public page.",
                  "One h1 per page, headings never skip levels, landmarks are labelled.",
                  "Focus is always visible: 2px gold or forest ring with a 3px offset.",
                  "Text contrast ≥ 4.5:1; icons and boundaries ≥ 3:1; never colour alone.",
                  "Touch targets ≥ 44px; drawers trap focus and close on Escape.",
                  "prefers-reduced-motion disables CSS animation and Motion transforms.",
                  "Automated axe checks run on every page in the Playwright suite.",
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-success"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </Section>
      </div>
    </div>
  );
}
