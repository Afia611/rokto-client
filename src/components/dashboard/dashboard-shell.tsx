"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BrandLockup } from "@/components/brand/logo";
import { ROLE_LABELS } from "@/lib/blood";
import { getInitials } from "@/lib/format";
import type { AppUser } from "@/lib/types";
import { SidebarNav } from "./sidebar-nav";
import { SignOutButton } from "./sign-out-button";
import { UserMenu } from "./user-menu";

function SidebarContent({
  user,
  onNavigate,
}: {
  user: AppUser;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-6 pt-7 pb-6">
        <BrandLockup tone="cream" />
      </div>

      <div className="mx-6 h-px bg-sidebar-border" />

      <nav
        aria-label="Workspace navigation"
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6"
      >
        <p className="px-3 pb-2.5 text-[0.62rem] font-bold tracking-[0.22em] text-sidebar-foreground/35 uppercase">
          Menu
        </p>
        <SidebarNav role={user.role} onNavigate={onNavigate} />
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <Link
          href="/dashboard/profile"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3 outline-none transition-colors hover:bg-white/[0.07] focus-visible:ring-3 focus-visible:ring-cream/30"
        >
          <Avatar className="size-10 ring-1 ring-white/10">
            {user.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
            ) : null}
            <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-sidebar-foreground">
              {user.name}
            </span>
            <span className="block truncate text-xs text-sidebar-foreground/50">
              {ROLE_LABELS[user.role]} · {user.bloodGroup ?? "No blood group"}
            </span>
          </span>
        </Link>
        <SignOutButton />
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: AppUser;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink text-sidebar-foreground lg:flex">
        <SidebarContent user={user} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label="Open navigation menu"
                  className="rounded-lg text-foreground hover:bg-muted lg:hidden"
                >
                  <Menu className="size-5" strokeWidth={1.9} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                showCloseButton
                className="w-[18.5rem] gap-0 border-sidebar-border bg-ink p-0 text-sidebar-foreground sm:max-w-[18.5rem] [&_[data-slot=sheet-close]]:text-sidebar-foreground/60 [&_[data-slot=sheet-close]]:hover:bg-white/10 [&_[data-slot=sheet-close]]:hover:text-sidebar-foreground [&_[data-slot=sheet-close]]:focus-visible:ring-cream/30"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation</SheetTitle>
                  <SheetDescription>
                    Workspace menu and account controls
                  </SheetDescription>
                </SheetHeader>
                <SidebarContent
                  user={user}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <div className="min-w-0 lg:hidden">
              <BrandLockup subtitle={false} />
            </div>

            <p className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
              <span>Workspace</span>
              <span aria-hidden="true" className="text-border">
                /
              </span>
              <span className="font-semibold text-foreground">
                {ROLE_LABELS[user.role]}
              </span>
            </p>
          </div>

          <UserMenu user={user} />
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="rokto-workspace-content mx-auto w-full max-w-6xl">{children}</div>
        </main>

        <footer className="px-4 pb-6 text-center text-xs text-muted-foreground sm:px-6 lg:px-10 lg:text-left">
          Rokto · Donation coordination workspace · Keep your profile current.
        </footer>
      </div>
    </div>
  );
}
