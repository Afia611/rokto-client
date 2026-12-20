import {
  DONATION_REQUEST_STATUS_LABELS,
  type DonationRequestStatus,
} from "@/lib/donation";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  DonationRequestStatus,
  { badge: string; dot: string }
> = {
  pending: {
    badge: "bg-warning-soft text-warning",
    dot: "bg-warning",
  },
  inprogress: {
    badge: "bg-primary/[0.08] text-primary",
    dot: "bg-primary",
  },
  done: {
    badge: "bg-success-soft text-success",
    dot: "bg-success",
  },
  canceled: {
    badge: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
};

export function DonationStatusBadge({
  status,
  className,
}: {
  status: DonationRequestStatus;
  className?: string;
}) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.pending;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        style.badge,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", style.dot)}
      />
      {DONATION_REQUEST_STATUS_LABELS[status]}
    </span>
  );
}
