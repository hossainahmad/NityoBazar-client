import { ProductCard } from "@/features/catalogue/components/product-card";
import type { ProductSummary } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

type ProductGridProps = {
  products: ProductSummary[];
  className?: string;
};

/** Responsive product grid: two columns on phones, four on desktop. */
export function ProductGrid({ products, className }: ProductGridProps) {
  return (
    <ul role="list" className={cn("grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4", className)}>
      {products.map((product) => (
        <li key={product.id} className="h-full">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
