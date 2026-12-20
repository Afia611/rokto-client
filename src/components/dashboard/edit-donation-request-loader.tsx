"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import {
  DonationRequestLoadErrorState,
  DonationRequestNotFoundState,
  SessionExpiredState,
} from "@/components/dashboard/request-states";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DonationRequestRecord,
  type DonationRequestResponse,
} from "@/lib/api";
import { DonationRequestForm } from "./donation-request-form";

type LoadedResult =
  | { key: string; kind: "success"; request: DonationRequestRecord }
  | { key: string; kind: "error"; status: number; message: string };

export function EditDonationRequestLoader({
  id,
  backHref = "/dashboard",
  backLabel = "Back to dashboard",
}: {
  id: string;
  backHref?: string;
  backLabel?: string;
}) {
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `${id}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();

    apiFetch<DonationRequestResponse>(
      `/api/donation-requests/${encodeURIComponent(id)}`,
      { signal: controller.signal },
    )
      .then(({ request }) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", request });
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
  }, [id, requestKey]);

  const state = result?.key === requestKey ? result : null;

  if (!state) {
    return <EditFormSkeleton />;
  }

  if (state.kind === "error") {
    if (state.status === 401) return <SessionExpiredState />;
    if (state.status === 403) {
      return (
        <ForbiddenState
          title="You can't edit this request"
          description="Only the donor who created this donation request or an administrator can edit it. The API re-checks ownership on every request."
        />
      );
    }
    if (state.status === 404) {
      return (
        <DonationRequestNotFoundState
          backHref={backHref}
          backLabel={backLabel}
        />
      );
    }
    return (
      <DonationRequestLoadErrorState
        message={state.message}
        onRetry={() => setReloadToken((value) => value + 1)}
        backHref={backHref}
      />
    );
  }

  const { request } = state;
  return (
    <DonationRequestForm
      key={request.id}
      mode="edit"
      requestId={request.id}
      initialRequest={request}
      requester={{
        name: request.requesterName,
        email: request.requesterEmail,
      }}
    />
  );
}

function EditFormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading donation request"
      className="rounded-2xl border border-border bg-card p-6 sm:p-8"
    >
      <Skeleton className="h-7 w-64" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <Skeleton className="mt-1.5 h-4 w-3/4 max-w-md" />

      <div className="mt-8 space-y-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
        <div className="h-px bg-border/80" />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <div className="h-px bg-border/80" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-11 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      </div>
      <span className="sr-only">Loading donation request…</span>
    </div>
  );
}
