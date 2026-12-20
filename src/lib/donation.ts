/**
 * Blood donation request statuses. Keep in sync with blood-donation-server
 * (`src/lib/donation.ts`).
 */
export const DONATION_REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type DonationRequestStatus =
  (typeof DONATION_REQUEST_STATUSES)[number];

export const DONATION_REQUEST_STATUS_LABELS: Record<
  DonationRequestStatus,
  string
> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
};

export function isDonationRequestStatus(
  value: unknown,
): value is DonationRequestStatus {
  return (
    typeof value === "string" &&
    (DONATION_REQUEST_STATUSES as readonly string[]).includes(value)
  );
}
