import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireActiveUser } from "@/lib/session";

/**
 * Server-side guard for every /dashboard route. The session is resolved
 * against the database on each request, so blocked or deleted accounts lose
 * access immediately even if they still hold a token.
 */
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireActiveUser();
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
