"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  type DeleteDonationRequestResponse,
  type DonationRequestRecord,
} from "@/lib/api";
import { formatLocalDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Shared confirmation dialog for deleting a donation request. Used by both
 * the request table and the details page.
 */
export function DeleteDonationRequestDialog({
  request,
  open,
  onOpenChange,
  onDeleted,
}: {
  request: DonationRequestRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (pending) return;
    if (!nextOpen) setError(null);
    onOpenChange(nextOpen);
  }

  async function confirmDelete() {
    if (!request || pending) return;
    setPending(true);
    setError(null);
    try {
      await apiFetch<DeleteDonationRequestResponse>(
        `/api/donation-requests/${encodeURIComponent(request.id)}`,
        { method: "DELETE" },
      );
      toast.success("Donation request deleted", {
        description: `The request for ${request.recipientName} has been permanently removed.`,
      });
      onOpenChange(false);
      onDeleted();
    } catch (caught) {
      setError(getErrorMessage(caught));
      if (caught instanceof ApiError) {
        if (caught.status === 404) {
          setError(null);
          onOpenChange(false);
          onDeleted();
        } else if ([401, 403, 409].includes(caught.status)) {
          onDeleted();
        }
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="rounded-2xl p-5 sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="rounded-xl bg-destructive/10 text-destructive">
            <Trash2 className="size-5" />
          </AlertDialogMedia>
          <AlertDialogTitle className="font-display text-xl font-medium text-foreground">
            Delete donation request?
          </AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">
            This permanently removes the request for{" "}
            <span className="font-semibold text-foreground">
              {request?.recipientName ?? "this recipient"}
            </span>
            . This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {request ? (
          <div className="rounded-xl border border-border/80 bg-background/60 p-3">
            <p className="text-sm font-semibold text-foreground">
              {request.recipientName}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {request.recipientUpazila}, {request.recipientDistrict} ·{" "}
              {request.bloodGroup} · {formatLocalDate(request.donationDate)}
            </p>
          </div>
        ) : null}

        {error ? (
          <Alert
            variant="destructive"
            className="rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-2.5"
          >
            <AlertCircle />
            <AlertDescription className="text-xs text-foreground/75">
              {error}
            </AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter className="rounded-b-2xl">
          <AlertDialogCancel
            disabled={pending}
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground"
          >
            Keep request
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              void confirmDelete();
            }}
            className={cn(
              "h-10 rounded-lg bg-destructive px-4 text-sm font-semibold text-white hover:bg-[#981d16]",
            )}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {pending ? "Deleting…" : "Delete request"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
