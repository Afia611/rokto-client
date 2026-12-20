"use client";

import { Loader2, LogOut } from "lucide-react";
import { useSignOut } from "@/hooks/use-sign-out";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const { signOut, isPending } = useSignOut();

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={isPending}
      className={cn(
        "mt-3 flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/60 outline-none transition-colors hover:bg-white/[0.06] hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-cream/30 disabled:opacity-60",
        className,
      )}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <LogOut className="size-4" />
      )}
      {isPending ? "Signing out…" : "Sign out"}
    </button>
  );
}
