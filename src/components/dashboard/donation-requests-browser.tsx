"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import {
  DonationRequestTable,
  DonationRequestsTableSkeleton,
} from "@/components/dashboard/donation-request-table";
import {
  SessionExpiredState,
} from "@/components/dashboard/request-states";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type DonationRequestsListResponse,
} from "@/lib/api";
import type { UserRole } from "@/lib/blood";
import {
  DONATION_REQUEST_STATUSES,
  DONATION_REQUEST_STATUS_LABELS,
  type DonationRequestStatus,
} from "@/lib/donation";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const SELECT_TRIGGER_CLASSES =
  "h-10 w-full rounded-lg border-input bg-background/60 text-sm sm:w-[11.5rem]";

type StatusFilter = DonationRequestStatus | "all";

type LoadedResult =
  | { key: string; kind: "success"; data: DonationRequestsListResponse }
  | {
      key: string;
      kind: "error";
      message: string;
      status: number;
    };

/**
 * Shared, server-paginated request browser for both "My donation requests"
 * and the admin/volunteer review queue. Newest-first ordering and status
 * filtering happen on the API; changing the filter resets to page 1.
 */
export function DonationRequestsBrowser({
  mode,
  viewerRole,
  currentUserId,
}: {
  mode: "mine" | "all";
  viewerRole: UserRole;
  currentUserId: string;
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<LoadedResult | null>(null);

  const requestKey = `${mode}|${statusFilter}|${page}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (statusFilter !== "all") params.set("status", statusFilter);
    const endpoint =
      mode === "mine"
        ? "/api/donation-requests/mine"
        : "/api/donation-requests/all";

    apiFetch<DonationRequestsListResponse>(
      `${endpoint}?${params.toString()}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data: response });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        const apiError = error instanceof ApiError ? error : null;
        setResult({
          key: requestKey,
          kind: "error",
          message: getErrorMessage(error),
          status: apiError?.status ?? 0,
        });
      });

    return () => controller.abort();
  }, [mode, page, requestKey, statusFilter]);

  const isFetching = result?.key !== requestKey;
  const current = result?.key === requestKey ? result : null;
  const data = current?.kind === "success" ? current.data : null;
  const errorState = current?.kind === "error" ? current : null;
  const isInitialLoading = isFetching && !data;

  const hasFilters = statusFilter !== "all";
  const emptyCopy =
    mode === "mine"
      ? {
          title: hasFilters
            ? "No requests match this status"
            : "No donation requests yet",
          description: hasFilters
            ? "Try a different status to see more of your donation requests."
            : "Create a request when someone you know needs blood. It will appear here as pending for a donor to accept.",
        }
      : {
          title: hasFilters
            ? "No requests match this status"
            : "No donation requests yet",
          description: hasFilters
            ? "Try a different status to review the rest of the request queue."
            : "When donors create blood donation requests, they will appear here for review.",
        };

  function clearFilters() {
    setStatusFilter("all");
    setPage(1);
  }

  function reload() {
    setReloadToken((value) => value + 1);
  }

  if (errorState?.status === 403) {
    return (
      <ForbiddenState
        title="You don't have access to these requests"
        description={
          mode === "all"
            ? "The request review queue is only available to administrators and volunteers."
            : "Only donor accounts can view and manage their own donation requests."
        }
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
              aria-label="Filter by request status"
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
            Newest requests appear first.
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
            We couldn&apos;t load donation requests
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
        <DonationRequestsTableSkeleton />
      ) : data.requests.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <ClipboardList className="size-5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-foreground">
            {emptyCopy.title}
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {emptyCopy.description}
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
          ) : mode === "mine" ? (
            <Button
              asChild
              className="mt-5 h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
            >
              <Link href="/dashboard/create-donation-request">
                <FilePlus2 className="size-4" />
                Create donation request
              </Link>
            </Button>
          ) : null}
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
            <DonationRequestTable
              requests={data.requests}
              viewerRole={viewerRole}
              currentUserId={currentUserId}
              onChanged={reload}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {start}–{end}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">{total}</span>{" "}
              {total === 1 ? "request" : "requests"}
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
    </div>
  );
}
