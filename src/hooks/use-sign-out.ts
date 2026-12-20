"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

/**
 * Ends the Better Auth session and returns the visitor to /login. Tokens are
 * never kept in browser storage; only the httpOnly session cookie exists.
 */
export function useSignOut() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const signOut = useCallback(async () => {
    if (isPending) return;
    setIsPending(true);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(
          error.message || "We couldn't sign you out. Please try again.",
        );
        setIsPending(false);
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("We couldn't sign you out. Please try again.");
      setIsPending(false);
    }
  }, [isPending, router]);

  return { signOut, isPending };
}
