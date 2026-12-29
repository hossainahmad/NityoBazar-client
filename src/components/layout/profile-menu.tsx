"use client";

import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getDashboardPath, ROUTES } from "@/lib/routes";
import { useAuth } from "@/providers/auth-provider";
import type { SessionUser } from "@/types/auth";

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "NB";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

/** Signed-in account menu: dashboard link, profile and logout. */
export function ProfileMenu({ user }: { user: SessionUser }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const dashboardPath = getDashboardPath(user.role);
  const profilePath = user.role === "manager" ? ROUTES.managerProfile : ROUTES.profile;

  async function handleSignOut() {
    await signOut();
    toast.success("You have been signed out.");
    router.push("/");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${getInitials(user.name)} ${user.name}, open account menu`}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-transparent px-1.5 text-forest transition-colors hover:border-line hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream data-[state=open]:border-line data-[state=open]:bg-paper"
        >
          <Avatar className="size-8">
            {user.photoUrl ? <AvatarImage src={user.photoUrl} alt="" /> : null}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>{" "}
          <span className="hidden max-w-28 truncate text-sm font-semibold lg:inline">
            {user.name.split(" ")[0]}
          </span>
          <ChevronDown className="size-4 text-muted" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
        <div className="px-3 pb-2">
          <p className="truncate text-sm font-bold text-forest">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={dashboardPath}>
            <LayoutDashboard aria-hidden="true" />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={profilePath}>
            <User aria-hidden="true" />
            My profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={handleSignOut}>
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
