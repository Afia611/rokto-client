import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { DonationRequestsBrowser } from "@/components/dashboard/donation-requests-browser";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "All Blood Donation Requests",
};

export default async function AllBloodDonationRequestsPage() {
  const user = await requireActiveUser();
  const canReview = user.role === "admin" || user.role === "volunteer";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Coordination"
        title="All Blood Donation Requests"
        description={
          user.role === "admin"
            ? "Review every request across the network. Filter by status, view details, edit or delete requests, and mark in-progress requests done or canceled."
            : "Review every request across the network. Filter by status, view details and update in-progress requests to done or canceled."
        }
      />

      {canReview ? (
        <DonationRequestsBrowser
          mode="all"
          viewerRole={user.role}
          currentUserId={user.id}
        />
      ) : (
        <ForbiddenState
          title="Review access required"
          description="The all-requests queue is only available to administrators and volunteers. Donors can manage their own requests from My Donation Requests."
        />
      )}
    </div>
  );
}
