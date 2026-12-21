import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[]; next?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const next = typeof params.next === "string" && (params.next === "/funding" || /^\/donation-requests\/[0-9a-fA-F]{24}$/.test(params.next)) ? params.next : "/dashboard";

  // Active sessions skip the login screen. Blocked sessions stay here so the
  // visitor can see why access stopped and end the stale session.
  if (user?.status === "active") {
    redirect(next);
  }

  const reason = Array.isArray(params.reason) ? params.reason[0] : params.reason;
  const blockedSession = user?.status === "blocked";

  return (
    <LoginForm
      next={next}
      blockedSession={blockedSession}
      showBlockedNotice={blockedSession || reason === "blocked"}
    />
  );
}
