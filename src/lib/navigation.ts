export type NavItem = {
  label: string;
  href: string;
};

/** Primary navigation shown before login. Dashboard is appended when signed in. */
export const mainNav: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
];

/** Exact match for `/`; prefix match for section routes such as `/shop`. */
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
