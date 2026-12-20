"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  type DonationRequestRecord,
  type DonationRequestResponse,
} from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Valid `inprogress -> done|canceled` controls. Rendered only while a request
 * is in progress; pending requests must be accepted by a donor first and
 * completed/canceled requests are terminal.
 */
export function RequestStatusActions({
  request,
  onChanged,
  size = "sm",
  className,
}: {
  request: DonationRequestRecord;
  onChanged: () => void;
  size?: "sm" | "default";
  className?: string;
}) {
  const [pending, setPending] = useState<"done" | "canceled" | null>(null);

  if (request.status !== "inprogress") return null;

  async function updateStatus(nextStatus: "done" | "canceled") {
    if (pending) return;
    setPending(nextStatus);
    try {
      await apiFetch<DonationRequestResponse>(
        `/api/donation-requests/${encodeURIComponent(request.id)}/status`,
        {
          method: "PATCH",
          body: { status: nextStatus },
        },
      );
      toast.success(
        nextStatus === "done"
          ? "Request marked as done"
          : "Request canceled",
        {
          description:
            nextStatus === "done"
              ? `The request for ${request.recipientName} is now complete.`
              : `The request for ${request.recipientName} has been canceled.`,
        },
      );
      onChanged();
    } catch (error) {
      toast.error("Couldn't update request status", {
        description: getErrorMessage(error),
      });
      if (
        error instanceof ApiError &&
        [401, 403, 404, 409].includes(error.status)
      ) {
        onChanged();
      }
    } finally {
      setPending(null);
    }
  }

  const compact = size === "sm";
  const buttonSize = compact ? "h-8 rounded-lg px-2.5 text-xs font-semibold" : "h-10 rounded-lg px-3.5 text-sm font-semibold";

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending !== null}
        onClick={() => void updateStatus("done")}
        aria-label={`Mark request for ${request.recipientName} as done`}
        title="Mark as done"
        className={cn(
          buttonSize,
          "border-success/30 bg-success-soft text-success hover:bg-success/15 hover:text-success",
        )}
      >
        {pending === "done" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <CheckCircle2 className="size-3.5" />
        )}
        Done
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending !== null}
        onClick={() => void updateStatus("canceled")}
        aria-label={`Cancel request for ${request.recipientName}`}
        title="Cancel request"
        className={cn(
          buttonSize,
          "border-destructive/25 bg-card text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive",
        )}
      >
        {pending === "canceled" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <XCircle className="size-3.5" />
        )}
        Cancel
      </Button>
    </div>
  );
}
