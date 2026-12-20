"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/blood";
import { getNavForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function getHashSnapshot() {
  return window.location.hash;
}

function getServerHashSnapshot() {
  return "";
}

export function SidebarNav({
  role,
  onNavigate,
}: {
  role: UserRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const hash = useSyncExternalStore(
    subscribeToHash,
    getHashSnapshot,
    getServerHashSnapshot,
  );
  const items = getNavForRole(role);

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const [itemPath = "", itemHash] = item.href.split("#");
        const anchor = itemHash ? `#${itemHash}` : "";
        const active = anchor
          ? pathname === itemPath && hash === anchor
          : pathname === itemPath;
        const Icon = item.icon;

        const linkClasses = cn(
          "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-cream/30",
          active
            ? "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            : "text-sidebar-foreground/65 hover:bg-white/[0.06] hover:text-sidebar-foreground",
        );

        const content = (
          <>
            <Icon
              aria-hidden="true"
              strokeWidth={1.9}
              className={cn(
                "size-[1.15rem] shrink-0 transition-colors",
                active
                  ? "text-primary-foreground"
                  : "text-sidebar-foreground/45 group-hover:text-sidebar-foreground/80",
              )}
            />
            <span>{item.label}</span>
          </>
        );

        return (
          <li key={item.href}>
            {anchor ? (
              // Native anchors handle in-page hash scrolling reliably; this is
              // used for the volunteer notes shortcut on the overview page.
              <a
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={linkClasses}
              >
                {content}
              </a>
            ) : (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={linkClasses}
              >
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
