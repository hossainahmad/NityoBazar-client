"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  images: string[];
  name: string;
  className?: string;
};

/** Product photo gallery with a large cover image and accessible thumbnails. */
export function ProductGallery({ images, name, className }: ProductGalleryProps) {
  const validImages = images.filter((image) => Boolean(image));
  const [selected, setSelected] = useState(0);
  const activeIndex = Math.min(selected, Math.max(0, validImages.length - 1));
  const activeImage = validImages[activeIndex];

  return (
    <div className={className}>
      <div className="rounded-md border border-forest/15 bg-paper p-2 sm:p-3">
        <div className="relative aspect-square overflow-hidden rounded-sm border border-line bg-cream-deep sm:aspect-[4/3]">
          {activeImage ? (
            <Image
              key={activeImage}
              src={activeImage}
              alt={name}
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div
              role="img"
              aria-label={`${name} — no photo available`}
              className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted"
            >
              <ImageOff className="size-10" aria-hidden="true" />
              <span className="text-sm font-medium">No photo available</span>
            </div>
          )}
        </div>
      </div>

      {validImages.length > 1 ? (
        <ul role="list" aria-label="Product images" className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
          {validImages.map((image, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={`${image}-${index}`}>
                <button
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-label={`Show image ${index + 1} of ${validImages.length}`}
                  aria-pressed={isActive}
                  className={cn(
                    "relative block aspect-square w-full overflow-hidden rounded-sm border-2 bg-paper transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                    isActive
                      ? "border-forest ring-1 ring-gold/70"
                      : "border-line hover:border-forest/40",
                  )}
                >
                  <Image src={image} alt="" fill unoptimized sizes="120px" className="object-cover" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
