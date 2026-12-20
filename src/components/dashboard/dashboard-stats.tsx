"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Droplets,
  RefreshCw,
  UsersRound,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { SessionExpiredState } from "@/components/dashboard/request-states";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DashboardStatsResponse,
} from "@/lib/api";

type LoadedResult =
  | { key: string; kind: "success"; data: DashboardStatsResponse["stats"] }
  | { key: string; kind: "error"; status: number; message: string };

/**
 * Live, database-backed totals for administrators and volunteers. Total
 * funding is intentionally `0 BDT` because payments/funding are not part of
 * this phase.
 */
export function DashboardStats() {
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `stats|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();

    apiFetch<DashboardStatsResponse>("/api/dashboard/stats", {
      signal: controller.signal,
    })
      .then(({ stats }) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data: stats });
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
      <div
        role="status"
        aria-label="Loading dashboard statistics"
        className="grid gap-5 md:grid-cols-3"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-10 w-20" />
              </div>
              <Skeleton className="size-11 rounded-xl" />
            </div>
            <Skeleton className="mt-5 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-2/3" />
          </div>
        ))}
        <span className="sr-only">Loading dashboard statistics…</span>
      </div>
    );
  }

  if (state.kind === "error") {
    if (state.status === 401) return <SessionExpiredState />;
    if (state.status === 403) {
      return (
        <ForbiddenState
          title="Dashboard statistics are restricted"
          description="Only active administrators and volunteers can view network statistics."
          showBack={false}
        />
      );
    }
    return (
      <div
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center"
      >
        <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 font-display text-xl font-medium text-foreground">
          We couldn&apos;t load network statistics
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

  const stats = state.data;
  const cards = [
    {
      label: "Total Donors",
      value: stats.totalDonors.toLocaleString("en-US"),
      description: "Registered accounts with the donor role.",
      icon: UsersRound,
      tone: "bg-primary/[0.07] text-primary",
    },
    {
      label: "Total Funding",
      value: `${stats.totalFunding.toLocaleString("en-US")} ${stats.currency}`,
      description:
        "Funding collection is not enabled in this phase, so this placeholder is intentionally 0 BDT.",
      icon: Wallet,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Total Blood Donation Requests",
      value: stats.totalRequests.toLocaleString("en-US"),
      description: "All blood donation requests across every status.",
      icon: Droplets,
      tone: "bg-success-soft text-success",
    },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[0.68rem] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                  {card.label}
                </p>
                <p className="mt-3 font-display text-[2.4rem] leading-none font-semibold tracking-tight text-foreground">
                  {card.value}
                </p>
              </div>
              <span
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </span>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {card.description}
            </p>
          </article>
        );
      })}
    </div>
  );
}
