"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Loader2, Pencil, Share2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequestShare } from "@/hooks/use-request-share";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DonationRequestRecord } from "@/lib/api";
import type { UserRole } from "@/lib/blood";
import {
  formatLocalDate,
  formatLocalTime,
  getInitials,
} from "@/lib/format";
import {
  DeleteDonationRequestDialog,
} from "./delete-donation-request-dialog";
import { DonationStatusBadge } from "./donation-status-badge";
import { RequestStatusActions } from "./request-status-actions";

const HEAD_CLASSES =
  "h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase";

const ICON_ACTION_CLASSES =
  "size-8 rounded-lg border-border bg-card text-muted-foreground hover:border-primary/30 hover:bg-primary/[0.06] hover:text-primary";

/**
 * Shared blood donation request table. Columns and actions adapt to the
 * viewer's role: owners and administrators can edit/delete, volunteers get
 * view + valid status updates only, and donor contact details are rendered
 * only while a request is in progress.
 */
export function DonationRequestTable({
  requests,
  viewerRole,
  currentUserId,
  onChanged,
}: {
  requests: DonationRequestRecord[];
  viewerRole: UserRole;
  currentUserId: string;
  onChanged: () => void;
}) {
  const [deleteTarget, setDeleteTarget] =
    useState<DonationRequestRecord | null>(null);
  const { share, sharingId } = useRequestShare();

  return (
    <>
      <Table className="min-w-[1120px]">
        <TableHeader>
          <TableRow className="border-border bg-muted/45 hover:bg-muted/45">
            <TableHead className={`${HEAD_CLASSES} pl-5`}>Recipient name</TableHead>
            <TableHead className={HEAD_CLASSES}>Recipient location</TableHead>
            <TableHead className={HEAD_CLASSES}>Donation date</TableHead>
            <TableHead className={HEAD_CLASSES}>Donation time</TableHead>
            <TableHead className={HEAD_CLASSES}>Blood group</TableHead>
            <TableHead className={HEAD_CLASSES}>Status</TableHead>
            <TableHead className={HEAD_CLASSES}>Donor information</TableHead>
            <TableHead className={`${HEAD_CLASSES} pr-5 text-right`}>
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => {
            const isOwner = request.requesterId === currentUserId;
            const canEdit =
              viewerRole === "admin" ||
              (viewerRole === "donor" && isOwner);
            const canDelete = canEdit;
            const canUpdateStatus =
              viewerRole === "admin" ||
              viewerRole === "volunteer" ||
              (viewerRole === "donor" && isOwner);
            const donorVisible =
              request.status === "inprogress" &&
              Boolean(request.donorName || request.donorEmail);

            return (
              <TableRow
                key={request.id}
                className="border-border/70 hover:bg-muted/25"
              >
                <TableCell className="py-3.5 pl-5">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/[0.07] text-[0.68rem] font-bold text-primary"
                    >
                      {getInitials(request.recipientName)}
                    </span>
                    <span className="max-w-[11rem] truncate text-sm font-semibold text-foreground">
                      {request.recipientName}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <p className="text-sm text-foreground">
                    {request.recipientUpazila}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {request.recipientDistrict}
                  </p>
                </TableCell>

                <TableCell className="py-3.5 text-sm whitespace-nowrap text-foreground">
                  {formatLocalDate(request.donationDate)}
                </TableCell>

                <TableCell className="py-3.5 text-sm whitespace-nowrap text-foreground">
                  {formatLocalTime(request.donationTime)}
                </TableCell>

                <TableCell className="py-3.5">
                  <span className="inline-flex h-7 min-w-11 items-center justify-center rounded-lg bg-crimson-deep px-2 font-display text-[0.83rem] font-semibold text-cream">
                    {request.bloodGroup}
                  </span>
                </TableCell>

                <TableCell className="py-3.5">
                  <DonationStatusBadge status={request.status} />
                </TableCell>

                <TableCell className="py-3.5">
                  {donorVisible ? (
                    <div className="max-w-[12rem]">
                      <p className="truncate text-sm font-medium text-foreground">
                        {request.donorName ?? "—"}
                      </p>
                      <p
                        className="truncate text-xs text-muted-foreground"
                        title={request.donorEmail ?? undefined}
                      >
                        {request.donorEmail ?? "—"}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="py-3.5 pr-5">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <Button
                      asChild
                      variant="outline"
                      size="icon"
                      className={ICON_ACTION_CLASSES}
                    >
                      <Link
                        href={`/dashboard/donation-request/${encodeURIComponent(request.id)}`}
                        aria-label={`View request for ${request.recipientName}`}
                        title="View details"
                      >
                        <Eye className="size-4" />
                      </Link>
                    </Button>

                    {request.status === "pending" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => void share(request)}
                        disabled={sharingId === request.id}
                        aria-label={`Share public link for request for ${request.recipientName}`}
                        title="Share public request link"
                        className={ICON_ACTION_CLASSES}
                      >
                        {sharingId === request.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Share2 className="size-4" />
                        )}
                      </Button>
                    ) : null}

                    {canEdit ? (
                      <Button
                        asChild
                        variant="outline"
                        size="icon"
                        className={ICON_ACTION_CLASSES}
                      >
                        <Link
                          href={`/dashboard/edit-donation-request/${encodeURIComponent(request.id)}`}
                          aria-label={`Edit request for ${request.recipientName}`}
                          title="Edit request"
                        >
                          <Pencil className="size-4" />
                        </Link>
                      </Button>
                    ) : null}

                    {canDelete ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteTarget(request)}
                        aria-label={`Delete request for ${request.recipientName}`}
                        title="Delete request"
                        className="size-8 rounded-lg border-border bg-card text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : null}

                    {canUpdateStatus ? (
                      <RequestStatusActions
                        request={request}
                        onChanged={onChanged}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <DeleteDonationRequestDialog
        request={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onDeleted={() => {
          setDeleteTarget(null);
          onChanged();
        }}
      />
    </>
  );
}

export function DonationRequestsTableSkeleton({
  label = "Loading donation requests",
}: {
  label?: string;
}) {
  return (
    <div
      aria-label={label}
      role="status"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex h-11 items-center gap-6 border-b border-border bg-muted/45 px-5">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-14" />
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="ml-auto h-2.5 w-16" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-5 px-5 py-4">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="w-36 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="hidden w-28 space-y-2 sm:block">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="hidden h-3.5 w-14 md:block" />
            <Skeleton className="hidden h-6 w-16 rounded-lg md:block" />
            <Skeleton className="ml-auto h-6 w-20 rounded-full" />
            <Skeleton className="ml-auto h-8 w-24 rounded-lg" />
          </div>
        ))}
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}
