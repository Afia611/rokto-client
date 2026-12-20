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
  searchParams: Promise<{ reason?: string | string[] }>;
}) {
  const user = await getCurrentUser();

  // Active sessions skip the login screen. Blocked sessions stay here so the
  // visitor can see why access stopped and end the stale session.
  if (user?.status === "active") {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const reason = Array.isArray(params.reason) ? params.reason[0] : params.reason;
  const blockedSession = user?.status === "blocked";

  return (
    <LoginForm
      blockedSession={blockedSession}
      showBlockedNotice={blockedSession || reason === "blocked"}
    />
  );
}
