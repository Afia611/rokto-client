import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireActiveUser } from "@/lib/session";


export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireActiveUser();
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
