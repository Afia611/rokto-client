"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Droplet,
  Loader2,
  MapPin,
  RefreshCw,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequestShare } from "@/hooks/use-request-share";
import {
  ApiError,
  getErrorMessage,
  isAbortError,
  publicApiFetch,
  type PublicDonationShareRecord,
  type PublicDonationShareResponse,
} from "@/lib/api";
import { formatLocalDate } from "@/lib/format";

type LoadedResult =
  | { key: string; kind: "success"; request: PublicDonationShareRecord }
  | { key: string; kind: "error"; status: number; code?: string; message: string };

/**
 * Unauthenticated view for a shared pending donation request. The API only
 * returns blood group, district/upazila, date and id, so no private fields
 * can ever be rendered here.
 */
export function PublicRequestView({ id }: { id: string }) {
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const { share, sharingId } = useRequestShare();
  const requestKey = `${id}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();

    publicApiFetch<PublicDonationShareResponse>(
      `/api/public/donation-requests/${encodeURIComponent(id)}`,
      { signal: controller.signal, timeoutMs: 12_000 },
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
          code: error instanceof ApiError ? error.code : undefined,
          message: getErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [id, requestKey]);

  const state = result?.key === requestKey ? result : null;

  if (!state) {
    return (
      <div
        role="status"
        aria-label="Loading shared donation request"
        className="rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <Skeleton className="h-3 w-32" />
        <div className="mt-6 flex gap-6">
          <Skeleton className="size-24 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <Skeleton className="mt-7 h-16 w-full rounded-xl" />
        <span className="sr-only">Loading shared donation request…</span>
      </div>
    );
  }

  if (state.kind === "error") {
    const isNotFound = state.status === 404 || state.code === "REQUEST_NOT_FOUND";
    if (isNotFound) {
      return (
        <div
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <AlertCircle className="size-6" strokeWidth={1.8} />
          </div>
          <h1 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
            This request isn&apos;t available
          </h1>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            It may have been accepted, completed, canceled or removed. Only
            pending requests can be shared publicly.
          </p>
          <Button
            asChild
            className="mt-6 h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
          >
            <Link href="/">
              Open Rokto
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" strokeWidth={1.8} />
        </div>
        <h1 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
          We couldn&apos;t load this request
        </h1>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {state.message}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadToken((value) => value + 1)}
          className="mt-6 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  const { request } = state;

  return (
    <article className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
            Shared donation request
          </p>
          <h1 className="mt-2 font-display text-[1.9rem] leading-snug font-medium tracking-tight text-foreground sm:text-[2.2rem]">
            Blood donation needed
          </h1>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
          Pending
        </span>
      </div>

      <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="flex size-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-crimson-deep text-cream shadow-[0_12px_30px_-18px_rgba(111,19,34,0.8)]">
          <span className="text-[0.55rem] font-bold tracking-[0.2em] text-cream/60 uppercase">
            Blood group
          </span>
          <span className="mt-1.5 font-display text-[2.1rem] leading-none font-semibold">
            {request.bloodGroup}
          </span>
        </div>

        <dl className="grid min-w-0 flex-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              <MapPin aria-hidden="true" className="size-3.5" />
              Location
            </dt>
            <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
              {request.recipientUpazila}, {request.recipientDistrict}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              <CalendarDays aria-hidden="true" className="size-3.5" />
              Donation date
            </dt>
            <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
              {formatLocalDate(request.donationDate)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-7 rounded-xl bg-muted/60 px-4 py-3.5">
        <p className="text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
          What this link shows
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Only the blood group, district/upazila and donation date are shared
          publicly. Recipient names, contact details, hospital address and
          messages are never included. Sign in to Rokto to view the full request
          and coordinate a donation.
        </p>
      </div>

      <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          asChild
          className="h-11 w-full rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] hover:bg-crimson-deep sm:w-auto"
        >
          <Link href={`/donation-requests/${encodeURIComponent(request.id)}`}>
          <Droplet className="size-4" />
          View full request
          <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => void share(request)}
          disabled={sharingId === request.id}
          className="h-11 w-full rounded-lg border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-accent sm:w-auto"
        >
          {sharingId === request.id ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Share2 className="size-4" />
          )}
          Share this request
        </Button>
      </div>

      <p className="mt-6 flex items-start gap-2 border-t border-border/80 pt-5 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-primary"
        />
        This is a self-reported community request. Final donor eligibility is
        always decided by qualified medical staff at the hospital.
      </p>
    </article>
  );
}
