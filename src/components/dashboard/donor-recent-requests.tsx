"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DonationRequestTable } from "@/components/dashboard/donation-request-table";
import { DonationRequestsTableSkeleton } from "@/components/dashboard/donation-request-table";
import { SessionExpiredState } from "@/components/dashboard/request-states";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DonationRequestsListResponse,
} from "@/lib/api";
import type { UserRole } from "@/lib/blood";

type LoadedResult =
  | { key: string; kind: "success"; data: DonationRequestsListResponse }
  | { key: string; kind: "error"; status: number; message: string };

/**
 * Donor dashboard section showing the three newest own requests using the
 * shared request table. The whole section is hidden when the donor has no
 * requests yet.
 */
export function DonorRecentRequests({
  role,
  currentUserId,
}: {
  role: UserRole;
  currentUserId: string;
}) {
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `recent|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();

    apiFetch<DonationRequestsListResponse>(
      "/api/donation-requests/mine?page=1&limit=3",
      { signal: controller.signal },
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setResult({
          key: requestKey,
          kind: "error",
          status: error instanceof ApiError ? error.status : 0,
          message: getErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [requestKey]);

  const state = result?.key === requestKey ? result : null;

  if (!state) {
    return (
      <section aria-label="Recent donation requests" className="space-y-4">
        <div className="space-y-2">
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
            Latest activity
          </p>
          <h2 className="font-display text-[1.7rem] leading-snug font-medium text-foreground">
            Recent donation requests
          </h2>
        </div>
        <DonationRequestsTableSkeleton label="Loading recent donation requests" />
      </section>
    );
  }

  if (state.kind === "error") {
    if (state.status === 401) return <SessionExpiredState />;
    if (state.status === 403) return null;
    return (
      <div
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center"
      >
        <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 font-display text-xl font-medium text-foreground">
          We couldn&apos;t load your recent requests
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {state.message}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadToken((value) => value + 1)}
          className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  const { requests } = state.data;
  if (requests.length === 0) return null;

  return (
    <section aria-labelledby="recent-requests-title" className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
            Latest activity
          </p>
          <h2
            id="recent-requests-title"
            className="mt-1.5 font-display text-[1.7rem] leading-snug font-medium text-foreground"
          >
            Recent donation requests
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Your three newest requests, newest first.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          className="h-10 w-fit rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
        >
          <Link href="/dashboard/my-donation-requests">
            View My All Requests
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <DonationRequestTable
          requests={requests}
          viewerRole={role}
          currentUserId={currentUserId}
          onChanged={() => setReloadToken((value) => value + 1)}
        />
      </div>
    </section>
  );
}
