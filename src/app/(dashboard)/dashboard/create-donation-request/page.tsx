import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { DonationRequestForm } from "@/components/dashboard/donation-request-form";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Create Donation Request",
};

export default async function CreateDonationRequestPage() {
  const user = await requireActiveUser();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Donation requests"
        title="Create Donation Request"
        description="Share the recipient, location and timing so a matching donor can accept the request. Requester details come from your verified account."
      />

      {user.role === "donor" ? (
        <DonationRequestForm
          mode="create"
          requester={{ name: user.name, email: user.email }}
        />
      ) : (
        <ForbiddenState
          title="Donor access required"
          description="Only active donors can create blood donation requests. Administrators and volunteers can review existing requests from All Blood Donation Requests."
        />
      )}
    </div>
  );
}
