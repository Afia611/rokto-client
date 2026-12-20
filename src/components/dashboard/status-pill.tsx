import type { AccountStatus } from "@/lib/blood";
import { cn } from "@/lib/utils";

export function StatusPill({
  status,
  className,
}: {
  status: AccountStatus;
  className?: string;
}) {
  const active = status === "active";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        active
          ? "bg-success-soft text-success"
          : "bg-destructive/10 text-destructive",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          active ? "bg-success" : "bg-destructive",
        )}
      />
      {active ? "Active" : "Blocked"}
    </span>
  );
}
