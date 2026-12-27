import Image from "next/image";

import { cn } from "@/lib/utils";

type LogoVariant = "full" | "light" | "mark";

const LOGO_ASSETS: Record<
  LogoVariant,
  { src: string; width: number; height: number; defaultAlt: string }
> = {
  full: {
    src: "/brand/nityobazar-logo.png",
    width: 1200,
    height: 300,
    defaultAlt: "NityoBazar — Your Everyday Bazar.",
  },
  light: {
    src: "/brand/nityobazar-logo-light.png",
    width: 1200,
    height: 300,
    defaultAlt: "NityoBazar — Your Everyday Bazar.",
  },
  mark: {
    src: "/brand/nityobazar-mark.png",
    width: 422,
    height: 387,
    defaultAlt: "NityoBazar shopping bag and leaf mark",
  },
};

export type LogoProps = {
  /** `full` for light surfaces, `light` for dark surfaces, `mark` for the icon only. */
  variant?: LogoVariant;
  /** Control size with height utilities (e.g. `h-11 w-auto`). */
  className?: string;
  /** Preload above-the-fold logo (navbar). */
  preload?: boolean;
  alt?: string;
};

/**
 * Renders the approved NityoBazar artwork. Assets are generated from the single
 * source file by `npm run brand:assets` — never redraw or substitute this logo.
 */
export function Logo({ variant = "full", className, preload = false, alt }: LogoProps) {
  const asset = LOGO_ASSETS[variant];

  return (
    <Image
      src={asset.src}
      alt={alt ?? asset.defaultAlt}
      width={asset.width}
      height={asset.height}
      preload={preload}
      draggable={false}
      className={cn("h-auto w-auto select-none", className)}
    />
  );
}
