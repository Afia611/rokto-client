"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Droplet,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Share2,
  Trash2,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRequestShare } from "@/hooks/use-request-share";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { DeleteDonationRequestDialog } from "@/components/dashboard/delete-donation-request-dialog";
import { DonationStatusBadge } from "@/components/dashboard/donation-status-badge";
import { RequestStatusActions } from "@/components/dashboard/request-status-actions";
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
import type { UserRole } from "@/lib/blood";
import { formatDate, formatLocalDate, formatLocalTime } from "@/lib/format";

type LoadedResult =
  | { key: string; kind: "success"; request: DonationRequestRecord }
  | { key: string; kind: "error"; status: number; message: string };

function statusGuidance(request: DonationRequestRecord): string {
  switch (request.status) {
    case "pending":
      return "Waiting for a donor to accept. Pending requests cannot be marked done or canceled until a donor accepts them.";
    case "inprogress":
      return "A donor has accepted this request. Mark it done once the donation is complete, or cancel it if plans change.";
    case "done":
      return "This donation request is complete and final.";
    case "canceled":
      return "This donation request was canceled and is final.";
  }
}

export function DonationRequestDetails({
  id,
  viewerRole,
  currentUserId,
}: {
  id: string;
  viewerRole: UserRole;
  currentUserId: string;
}) {
  const router = useRouter();
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { share, sharingId } = useRequestShare();
  const requestKey = `${id}|${reloadToken}`;

  const backHref =
    viewerRole === "donor"
      ? "/dashboard/my-donation-requests"
      : "/dashboard/all-blood-donation-request";
  const backLabel =
    viewerRole === "donor" ? "Back to my requests" : "Back to all requests";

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
    return <DetailsSkeleton />;
  }

  if (state.kind === "error") {
    if (state.status === 401) return <SessionExpiredState />;
    if (state.status === 403) {
      return (
        <ForbiddenState
          title="You can't view this request"
          description="Only the donor who created this request, the assigned donor, matching donors for pending requests, administrators and volunteers can view it. The API checks access with your current role on every request."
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
  const isOwner = request.requesterId === currentUserId;
  const canEdit =
    viewerRole === "admin" || (viewerRole === "donor" && isOwner);
  const canDelete = canEdit;
  const canUpdateStatus =
    viewerRole === "admin" ||
    viewerRole === "volunteer" ||
    (viewerRole === "donor" && isOwner);
  const donorVisible =
    request.status === "inprogress" &&
    Boolean(request.donorName || request.donorEmail);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          asChild
          variant="ghost"
          className="h-9 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Link href={backHref}>
            <ArrowLeft className="size-4" />
            {backLabel}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {request.status === "pending" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void share(request)}
              disabled={sharingId === request.id}
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
            >
              {sharingId === request.id ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Share2 className="size-4" />
              )}
              Share request
            </Button>
          ) : null}
          {request.status === "pending" && viewerRole === "donor" && !isOwner ? (
            <Button asChild><Link href={"/donation-requests/"+encodeURIComponent(request.id)}>Donate</Link></Button>
          ) : null}
          {canEdit ? (
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
            >
              <Link
                href={`/dashboard/edit-donation-request/${encodeURIComponent(request.id)}`}
              >
                <Pencil className="size-4" />
                Edit request
              </Link>
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              className="h-10 rounded-lg border-destructive/25 bg-card px-4 text-sm font-semibold text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-4" />
              Delete request
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-[0.68rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                  Recipient
                </p>
                <h2 className="mt-1.5 font-display text-[1.8rem] leading-snug font-medium text-foreground">
                  {request.recipientName}
                </h2>
              </div>
              <DonationStatusBadge
                status={request.status}
                className="w-fit shrink-0"
              />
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
                    <CalendarDays aria-hidden="true" className="size-3.5" />
                    Donation date
                  </dt>
                  <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
                    {formatLocalDate(request.donationDate)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    <Clock aria-hidden="true" className="size-3.5" />
                    Donation time
                  </dt>
                  <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
                    {formatLocalTime(request.donationTime)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    <Droplet aria-hidden="true" className="size-3.5" />
                    Recipient location
                  </dt>
                  <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
                    {request.recipientUpazila}, {request.recipientDistrict}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    Hospital
                  </dt>
                  <dd className="mt-1.5 text-[0.95rem] font-semibold break-words text-foreground">
                    {request.hospitalName}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-7 rounded-xl bg-muted/60 px-4 py-3.5">
              <p className="text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Full address
              </p>
              <p className="mt-1.5 text-sm leading-relaxed break-words text-foreground">
                {request.fullAddress}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <p className="text-[0.68rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Request message
            </p>
            <p className="mt-3 text-[0.95rem] leading-relaxed break-words whitespace-pre-line text-foreground">
              {request.requestMessage}
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/[0.07] text-primary">
                <UserRound aria-hidden="true" className="size-4" />
              </span>
              <h2 className="font-display text-[1.25rem] font-medium text-foreground">
                Requester
              </h2>
            </div>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">
                  Name
                </dt>
                <dd className="mt-1 font-semibold break-words text-foreground">
                  {request.requesterName}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Mail aria-hidden="true" className="size-3.5" />
                  Email
                </dt>
                <dd className="mt-1 font-semibold break-all text-foreground">
                  {request.requesterEmail}
                </dd>
              </div>
            </dl>
            <p className="mt-5 rounded-xl bg-muted/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              Contact details are shown only to people with access to this
              request: the requester, the assigned donor, matching donors for
              pending requests, administrators and volunteers.
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-[1.25rem] font-medium text-foreground">
              Donor information
            </h2>
            {donorVisible ? (
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-muted-foreground">
                    Donor name
                  </dt>
                  <dd className="mt-1 font-semibold break-words text-foreground">
                    {request.donorName ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-muted-foreground">
                    Donor email
                  </dt>
                  <dd className="mt-1 font-semibold break-all text-foreground">
                    {request.donorEmail ?? "—"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {request.status === "pending"
                  ? "No donor has accepted this request yet."
                  : request.status === "inprogress"
                    ? "Donor contact details are not available for this request."
                    : "Donor contact details are hidden once a request is completed or canceled."}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-[1.25rem] font-medium text-foreground">
              Request status
            </h2>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3.5 py-2.5">
              <span className="text-xs font-semibold text-muted-foreground">
                Current status
              </span>
              <DonationStatusBadge status={request.status} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {statusGuidance(request)}
            </p>

            {canUpdateStatus ? (
              <RequestStatusActions
                request={request}
                onChanged={() => setReloadToken((value) => value + 1)}
                size="default"
                className="mt-4"
              />
            ) : null}

            <div className="mt-5 space-y-1 border-t border-border/80 pt-4 text-xs text-muted-foreground">
              <p>Created {formatDate(request.createdAt)}</p>
              <p>Last updated {formatDate(request.updatedAt)}</p>
            </div>
          </section>
        </aside>
      </div>

      <DeleteDonationRequestDialog
        request={request}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => {
          setDeleteOpen(false);
          router.push(backHref);
          router.refresh();
        }}
      />
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading donation request"
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-56" />
            <div className="mt-7 flex gap-6">
              <Skeleton className="size-24 shrink-0 rounded-2xl" />
              <div className="grid flex-1 gap-5 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                ))}
              </div>
            </div>
            <Skeleton className="mt-7 h-20 w-full rounded-xl" />
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
          </div>
        </div>
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <Skeleton className="h-5 w-36" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading donation request…</span>
    </div>
  );
}
