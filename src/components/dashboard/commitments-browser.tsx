"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Loader2,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { DonationStatusBadge } from "@/components/dashboard/donation-status-badge";
import { SessionExpiredState } from "@/components/dashboard/request-states";
import {
  apiDownload,
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DonationCommitmentRecord,
  type DonationCommitmentsListResponse,
} from "@/lib/api";
import {
  DONATION_REQUEST_STATUSES,
  DONATION_REQUEST_STATUS_LABELS,
  type DonationRequestStatus,
} from "@/lib/donation";
import { formatLocalDate, formatLocalTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const HEAD_CLASSES =
  "h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase";
const SELECT_TRIGGER_CLASSES =
  "h-10 w-full rounded-lg border-input bg-background/60 text-sm sm:w-[11.5rem]";

type StatusFilter = DonationRequestStatus | "all";

type LoadedResult =
  | { key: string; kind: "success"; data: DonationCommitmentsListResponse }
  | { key: string; kind: "error"; message: string; status: number };

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a moment to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Read-only list of requests the signed-in donor accepted (stored `donorId`
 * matches them). Shows recipient, hospital, location, schedule and status,
 * plus a downloadable `.ics` calendar file for each active commitment. The
 * projection never includes requester contact details or request messages,
 * and no edit/delete/status controls are offered here.
 */
export function CommitmentsBrowser() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<LoadedResult | null>(null);
  const [calendarId, setCalendarId] = useState<string | null>(null);

  const requestKey = `${statusFilter}|${page}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (statusFilter !== "all") params.set("status", statusFilter);

    apiFetch<DonationCommitmentsListResponse>(
      `/api/donation-requests/mine/commitments?${params.toString()}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data: response });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setResult({
          key: requestKey,
          kind: "error",
          message: getErrorMessage(error),
          status: error instanceof ApiError ? error.status : 0,
        });
      });

    return () => controller.abort();
  }, [page, requestKey, statusFilter]);

  const isFetching = result?.key !== requestKey;
  const current = result?.key === requestKey ? result : null;
  const data = current?.kind === "success" ? current.data : null;
  const errorState = current?.kind === "error" ? current : null;
  const isInitialLoading = isFetching && !data;
  const hasFilters = statusFilter !== "all";

  function clearFilters() {
    setStatusFilter("all");
    setPage(1);
  }

  function reload() {
    setReloadToken((value) => value + 1);
  }

  async function addToCalendar(commitment: DonationCommitmentRecord) {
    if (calendarId) return;
    setCalendarId(commitment.id);
    try {
      const { blob, filename } = await apiDownload(
        `/api/donation-requests/mine/commitments/${encodeURIComponent(commitment.id)}/calendar`,
        `rokto-donation-${commitment.id}.ics`,
      );
      triggerDownload(blob, filename);
      toast.success("Calendar file downloaded", {
        description:
          "Open the .ics file to add the appointment to your calendar. The time is in Asia/Dhaka.",
      });
    } catch (error) {
      toast.error("Couldn't add this donation to your calendar", {
        description: getErrorMessage(error),
      });
    } finally {
      setCalendarId(null);
    }
  }

  if (errorState?.status === 403) {
    return (
      <ForbiddenState
        title="Donation commitments are for donor accounts"
        description="Only active donors can view the requests they have accepted. If you believe you need access, contact an administrator."
        showBack={false}
      />
    );
  }

  if (errorState?.status === 401) {
    return <SessionExpiredState />;
  }

  const currentPage = data?.pagination.page ?? page;
  const totalPages = data?.pagination.totalPages ?? 1;
  const total = data?.pagination.total ?? 0;
  const start =
    total === 0 ? 0 : Math.min((currentPage - 1) * PAGE_SIZE + 1, total);
  const end = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by commitment status"
              className={SELECT_TRIGGER_CLASSES}
            >
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {DONATION_REQUEST_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {DONATION_REQUEST_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Requests you accepted, newest first.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2">
          {hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-9 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Reset filter
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reload}
            disabled={isFetching}
            className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
          >
            <RefreshCw
              className={cn("size-3.5", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {errorState ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-foreground">
            We couldn&apos;t load your donation commitments
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {errorState.message}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reload}
            className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
          >
            <RefreshCw className="size-3.5" />
            Try again
          </Button>
        </div>
      ) : isInitialLoading || !data ? (
        <CommitmentsTableSkeleton />
      ) : data.commitments.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <HeartHandshake className="size-5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-foreground">
            {hasFilters
              ? "No commitments match this status"
              : "No donation commitments yet"}
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different status to see more of the requests you accepted."
              : "When you accept a pending blood donation request, it will appear here with the recipient, hospital, schedule and a calendar download."}
          </p>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
            >
              Reset filter
            </Button>
          ) : (
            <Button
              asChild
              className="mt-5 h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
            >
              <Link href="/dashboard">Browse matching requests</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div
            className={cn(
              "overflow-hidden rounded-2xl border border-border bg-card transition-opacity",
              isFetching && "opacity-60",
            )}
            aria-busy={isFetching}
          >
            <Table className="min-w-[1060px]">
              <TableHeader>
                <TableRow className="border-border bg-muted/45 hover:bg-muted/45">
                  <TableHead className={`${HEAD_CLASSES} pl-5`}>
                    Recipient
                  </TableHead>
                  <TableHead className={HEAD_CLASSES}>Hospital</TableHead>
                  <TableHead className={HEAD_CLASSES}>Location</TableHead>
                  <TableHead className={HEAD_CLASSES}>Date</TableHead>
                  <TableHead className={HEAD_CLASSES}>Time</TableHead>
                  <TableHead className={HEAD_CLASSES}>Blood group</TableHead>
                  <TableHead className={HEAD_CLASSES}>Status</TableHead>
                  <TableHead className={`${HEAD_CLASSES} pr-5 text-right`}>
                    Calendar
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.commitments.map((commitment) => {
                  const canAddToCalendar = commitment.status !== "canceled";
                  const isDownloading = calendarId === commitment.id;
                  return (
                    <TableRow
                      key={commitment.id}
                      className="border-border/70 hover:bg-muted/25"
                    >
                      <TableCell className="py-3.5 pl-5">
                        <span className="block max-w-[12rem] truncate text-sm font-semibold text-foreground">
                          {commitment.recipientName}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <div className="flex max-w-[14rem] items-start gap-2">
                          <Building2
                            aria-hidden="true"
                            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm text-foreground">
                              {commitment.hospitalName}
                            </p>
                            <p
                              className="truncate text-xs text-muted-foreground"
                              title={commitment.fullAddress}
                            >
                              {commitment.fullAddress}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <div className="flex max-w-[12rem] items-start gap-2">
                          <MapPin
                            aria-hidden="true"
                            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm text-foreground">
                              {commitment.recipientUpazila}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {commitment.recipientDistrict}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 text-sm whitespace-nowrap text-foreground">
                        {formatLocalDate(commitment.donationDate)}
                      </TableCell>

                      <TableCell className="py-3.5 text-sm whitespace-nowrap text-foreground">
                        {formatLocalTime(commitment.donationTime)}
                      </TableCell>

                      <TableCell className="py-3.5">
                        <span className="inline-flex h-7 min-w-11 items-center justify-center rounded-lg bg-crimson-deep px-2 font-display text-[0.83rem] font-semibold text-cream">
                          {commitment.bloodGroup}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <DonationStatusBadge status={commitment.status} />
                      </TableCell>

                      <TableCell className="py-3.5 pr-5 text-right">
                        {canAddToCalendar ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void addToCalendar(commitment)}
                            disabled={isDownloading || calendarId !== null}
                            aria-label={`Add to calendar: donation for ${commitment.recipientName}`}
                            className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/30 hover:bg-primary/[0.06] hover:text-primary"
                          >
                            {isDownloading ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <CalendarPlus className="size-3.5" />
                            )}
                            {isDownloading ? "Preparing…" : "Add to Calendar"}
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {start}–{end}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">{total}</span>{" "}
              {total === 1 ? "commitment" : "commitments"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={isFetching || currentPage <= 1}
                className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <span className="px-2 text-xs font-medium text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(currentPage + 1)}
                disabled={isFetching || currentPage >= totalPages}
                className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Calendar files contain only the appointment time (Asia/Dhaka) and the
        hospital location &mdash; never recipient names, contact details or
        messages.
      </p>
    </div>
  );
}

function CommitmentsTableSkeleton() {
  return (
    <div
      aria-label="Loading donation commitments"
      role="status"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex h-11 items-center gap-6 border-b border-border bg-muted/45 px-5">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="h-2.5 w-12" />
        <Skeleton className="ml-auto h-2.5 w-20" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-5 px-5 py-4">
            <Skeleton className="h-3.5 w-32" />
            <div className="w-40 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="ml-auto h-8 w-28 rounded-lg" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading donation commitments…</span>
    </div>
  );
}
