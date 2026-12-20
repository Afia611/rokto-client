"use client";

import Link from "next/link";
import { ChevronDown, Loader2, LogOut, UserRound } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSignOut } from "@/hooks/use-sign-out";
import { ROLE_LABELS } from "@/lib/blood";
import { getInitials } from "@/lib/format";
import type { AppUser } from "@/lib/types";

export function UserMenu({ user }: { user: AppUser }) {
  const { signOut, isPending } = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-2.5 rounded-full border border-border bg-card p-1 text-left shadow-[0_1px_2px_rgba(34,30,29,0.04)] outline-none transition-colors hover:border-primary/25 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 sm:pr-3"
        >
          <Avatar className="size-8">
            {user.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
            ) : null}
            <AvatarFallback className="bg-primary text-[0.7rem] font-bold text-primary-foreground">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 flex-col sm:flex">
            <span className="max-w-[9rem] truncate text-[0.83rem] leading-tight font-semibold text-foreground">
              {user.name}
            </span>
            <span className="text-[0.62rem] leading-tight font-bold tracking-[0.12em] text-muted-foreground uppercase">
              {ROLE_LABELS[user.role]}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-4 text-muted-foreground sm:block"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[16.5rem] rounded-xl border-border p-1.5 shadow-lg"
      >
        <DropdownMenuLabel className="px-1.5 py-2 font-normal">
          <span className="flex items-center gap-2.5">
            <Avatar className="size-9">
              {user.avatarUrl ? (
                <AvatarImage
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">
                {user.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </span>
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild className="gap-2.5 px-2 py-2 text-[0.83rem]">
          <Link href="/dashboard/profile">
            <UserRound aria-hidden="true" />
            My profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="gap-2.5 px-2 py-2 text-[0.83rem]">
          <Link href="/dashboard">Dashboard</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="gap-2.5 px-2 py-2 text-[0.83rem]">
          <Link href="/">Visit website</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isPending}
          onSelect={(event) => {
            event.preventDefault();
            void signOut();
          }}
          className="gap-2.5 px-2 py-2 text-[0.83rem]"
        >
          {isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <LogOut aria-hidden="true" />
          )}
          {isPending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
