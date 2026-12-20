"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  HeartHandshake,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DonationRequestTable,
  DonationRequestsTableSkeleton,
} from "@/components/dashboard/donation-request-table";
import { SessionExpiredState } from "@/components/dashboard/request-states";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DonationMatchingResponse,
} from "@/lib/api";
import type { BloodGroup, UserRole } from "@/lib/blood";

type LoadedResult =
  | { key: string; kind: "success"; data: DonationMatchingResponse }
  | { key: string; kind: "error"; status: number; message: string };

/**
 * Donor dashboard section listing up to three pending requests that match
 * the donor's registered blood group (same upazila/district prioritized).
 * Matching is based only on the recorded blood group and never makes a
 * medical compatibility or eligibility claim. The shared request table is
 * reused, so a matching donor only ever gets View and Share actions.
 */
export function MatchingRequests({
  role,
  currentUserId,
  bloodGroup,
}: {
  role: UserRole;
  currentUserId: string;
  bloodGroup: BloodGroup | null;
}) {
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `matching|${reloadToken}`;

  useEffect(() => {
    if (!bloodGroup) return;
    const controller = new AbortController();

    apiFetch<DonationMatchingResponse>("/api/donation-requests/matching", {
      signal: controller.signal,
    })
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
  }, [bloodGroup, requestKey]);

  if (!bloodGroup) {
    return (
      <section aria-labelledby="matching-requests-title" className="space-y-4">
        <div className="max-w-2xl">
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
            Matching requests
          </p>
          <h2
            id="matching-requests-title"
            className="mt-1.5 font-display text-[1.7rem] leading-snug font-medium text-foreground"
          >
            Requests matching your blood group
          </h2>
        </div>
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.08] text-primary">
              <UserRound className="size-5" strokeWidth={1.8} />
            </span>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              Add your blood group to your profile to see pending requests that
              match it. We prioritize requests in your district and upazila.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="h-10 w-fit shrink-0 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
          >
            <Link href="/dashboard/profile">Update profile</Link>
          </Button>
        </div>
      </section>
    );
  }

  const state = result?.key === requestKey ? result : null;

  return (
    <section aria-labelledby="matching-requests-title" className="space-y-4">
      <div className="max-w-2xl">
        <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
          Matching requests
        </p>
        <h2
          id="matching-requests-title"
          className="mt-1.5 font-display text-[1.7rem] leading-snug font-medium text-foreground"
        >
          Requests matching your blood group
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Up to three pending requests for {bloodGroup} blood, prioritizing your
          upazila and district. Matching uses the blood group on your profile
          only &mdash; it is not a medical compatibility or eligibility
          assessment. Open a request to review details and coordinate with the
          requester.
        </p>
      </div>

      {!state ? (
        <DonationRequestsTableSkeleton label="Loading matching donation requests" />
      ) : state.kind === "error" ? (
        state.status === 401 ? (
          <SessionExpiredState />
        ) : state.status === 403 ? null : (
          <div
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center"
          >
            <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <AlertCircle className="size-5" strokeWidth={1.8} />
            </div>
            <h3 className="mt-4 font-display text-xl font-medium text-foreground">
              We couldn&apos;t load matching requests
            </h3>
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
        )
      ) : state.data.requests.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <HeartHandshake className="size-5" strokeWidth={1.8} />
          </div>
          <h3 className="mt-4 font-display text-xl font-medium text-foreground">
            No matching requests right now
          </h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            There are no pending requests for {bloodGroup} blood at the moment.
            Check back later or keep your availability up to date.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-accent"
          >
            <Link href="/dashboard/my-donation-requests">
              View my donation requests
            </Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <DonationRequestTable
            requests={state.data.requests}
            viewerRole={role}
            currentUserId={currentUserId}
            onChanged={() => setReloadToken((value) => value + 1)}
          />
        </div>
      )}
    </section>
  );
}
