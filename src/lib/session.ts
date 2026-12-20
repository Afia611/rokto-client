import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import {
  normalizeBloodGroup,
  normalizeRole,
  normalizeStatus,
} from "./blood";
import type { AppUser } from "./types";

export type { AppUser };

function readText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readIsoDate(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.length > 0) return value;
  return null;
}

export function toAppUser(record: Record<string, unknown>): AppUser {
  return {
    id: String(record.id ?? ""),
    name: typeof record.name === "string" ? record.name : "",
    email: typeof record.email === "string" ? record.email : "",
    avatarUrl: readText(record.avatarUrl) ?? readText(record.image),
    bloodGroup: normalizeBloodGroup(record.bloodGroup),
    district: readText(record.district),
    upazila: readText(record.upazila),
    // Conservative defaults: only an explicit `true` opts in to either flag.
    availableForDonation: record.availableForDonation === true,
    directoryConsent: record.directoryConsent === true,
    role: normalizeRole(record.role),
    status: normalizeStatus(record.status),
    emailVerified: record.emailVerified === true,
    createdAt: readIsoDate(record.createdAt),
  };
}

/**
 * Resolves the Better Auth session against the database for the current
 * request. Deduplicated per render with React `cache`.
 */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  // Read request headers first: this marks the route as dynamic during builds
  // before any server environment or database configuration is resolved.
  const requestHeaders = await headers();
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) return null;
  return toAppUser(session.user as unknown as Record<string, unknown>);
});

/**
 * Server-side guard for protected pages. Redirects unauthenticated visitors
 * to /login and blocked accounts to /login?reason=blocked.
 */
export async function requireActiveUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.status !== "active") {
    redirect("/login?reason=blocked");
  }
  return user;
}
