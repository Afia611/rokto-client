import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand/logo";
import { UserMenu } from "@/components/dashboard/user-menu";
import { Button } from "@/components/ui/button";
import type { AppUser } from "@/lib/types";

export function PublicShell({ user, children }: { user: AppUser | null; children: ReactNode }) {
  const active = user?.status === "active";
  return <div className="min-h-dvh flex flex-col bg-background">
    <header className="border-b border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label="Rokto home"><BrandLockup subtitle={false}/></Link>
        <nav aria-label="Main navigation" className="order-last w-full sm:order-none sm:w-auto flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          <Link href="/donation-requests" className="transition-colors hover:text-primary">Donation requests</Link>
          <Link href="/search" className="transition-colors hover:text-primary">Search donors</Link>
          {active && <Link href="/funding" className="transition-colors hover:text-primary">Funding</Link>}
        </nav>
        {user ? <UserMenu user={user}/> : <div className="flex items-center gap-2"><Link href="/login" className="text-sm font-semibold px-2">Log in</Link><Button asChild><Link href="/register">Join Rokto</Link></Button></div>}
      </div>
    </header>
    <main className="flex-1">{children}</main>
    <footer className="bg-ink text-cream mt-12 pb-24 pt-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 grid gap-8 sm:grid-cols-3">
        <div><BrandLockup tone="cream"/><p className="mt-4 text-sm text-cream/75 max-w-xs">A community-led blood donation network for Bangladesh. Coordinate responsibly with qualified healthcare professionals.</p></div>
        <div className="grid gap-3 text-sm self-start [&_a]:w-fit [&_a]:hover:underline [&_a]:underline-offset-4"><p className="font-semibold">Explore Rokto</p><Link href="/donation-requests">Donation requests</Link><Link href="/search">Donor directory</Link><Link href="/#contact">Contact us</Link></div>
        <div className="grid gap-3 text-sm self-start [&_a]:w-fit [&_a]:hover:underline [&_a]:underline-offset-4"><p className="font-semibold">Your account</p><Link href={active ? "/dashboard" : "/login"}>{active ? "Dashboard" : "Sign in"}</Link><Link href="/register">Join as a donor</Link><p className="text-cream/70">© {new Date().getFullYear()} Rokto</p></div>
      </div>
    </footer>
  </div>
}
