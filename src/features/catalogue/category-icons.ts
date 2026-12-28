import {
  Apple,
  Carrot,
  Coffee,
  CookingPot,
  Egg,
  Fish,
  ShoppingBasket,
  SprayCan,
  Wheat,
  type LucideIcon,
} from "lucide-react";

const ICONS: Readonly<Record<string, LucideIcon>> = {
  carrot: Carrot,
  apple: Apple,
  wheat: Wheat,
  "cooking-pot": CookingPot,
  egg: Egg,
  coffee: Coffee,
  fish: Fish,
  "spray-can": SprayCan,
};

/** Maps a category's stored icon key to a Lucide icon, falling back to a basket. */
export function getCategoryIcon(icon: string | null | undefined): LucideIcon {
  if (!icon) return ShoppingBasket;
  return ICONS[icon] ?? ShoppingBasket;
}
