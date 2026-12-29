"use client";

import { ArrowRight, LogOut, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Logo } from "@/components/brand/logo";
import { getInitials } from "@/components/layout/profile-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatBDT } from "@/lib/format";
import { isNavItemActive, mainNav, type NavItem } from "@/lib/navigation";
import { getDashboardPath, ROUTES } from "@/lib/routes";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

type MobileNavProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pathname: string;
};

/** Slide-in navigation drawer for tablets and phones (Radix Dialog: focus trap + Escape). */
export function MobileNav({ open, onOpenChange, pathname }: MobileNavProps) {
  const { user, signOut } = useAuth();
  const router = useRouter();

  function close() {
    onOpenChange(false);
  }

  const items: NavItem[] = user
    ? [...mainNav, { label: "Dashboard", href: getDashboardPath(user.role) }]
    : [...mainNav];

  async function handleSignOut() {
    close();
    await signOut();
    toast.success("You have been signed out.");
    router.push("/");
    router.refresh();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent id="mobile-navigation" side="right" className="gap-0">
        <SheetHeader>
          <SheetTitle className="flex items-center">
            <Logo variant="full" className="h-9 w-auto" alt="" />
            <span className="sr-only">NityoBazar navigation menu</span>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Primary navigation, account actions and delivery information.
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Mobile primary" className="flex flex-col gap-1 px-4 py-5">
          {items.map((item) => {
            const active = isNavItemActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                  active
                    ? "bg-leaf-soft text-forest"
                    : "text-muted hover:bg-cream hover:text-forest",
                )}
              >
                {item.label}
                {active ? <span className="size-2 rounded-full bg-gold" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>

        <SheetFooter>
          {user ? (
            <>
              <div className="mb-1 flex items-center gap-3 rounded-2xl border border-line bg-cream px-3.5 py-3">
                <Avatar className="size-10">
                  {user.photoUrl ? <AvatarImage src={user.photoUrl} alt="" /> : null}
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-forest">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>
              <Button asChild className="w-full">
                <Link
                  href={user.role === "manager" ? ROUTES.managerProfile : ROUTES.profile}
                  onClick={close}
                >
                  My profile
                </Link>
              </Button>
              <Button type="button" variant="secondary" className="w-full" onClick={handleSignOut}>
                <LogOut aria-hidden="true" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button asChild className="w-full">
                <Link href="/register" onClick={close}>
                  Create account
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary" className="w-full">
                <Link href="/login" onClick={close}>
                  Log in
                </Link>
              </Button>
            </>
          )}
          <p className="flex items-start gap-2 pt-1.5 text-xs leading-relaxed text-muted">
            <Truck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            Free delivery on store orders over {formatBDT(siteConfig.delivery.freeThreshold)}.
          </p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
