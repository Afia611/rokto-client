import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { DonationRequestDetails } from "@/components/dashboard/donation-request-details";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Donation Request Details",
};

export default async function DonationRequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Donation requests"
        title="Donation Request Details"
        description="Review the recipient, schedule and donation message. Access to requester and donor contact details is enforced by the API."
      />
      <DonationRequestDetails
        id={id}
        viewerRole={user.role}
        currentUserId={user.id}
      />
    </div>
  );
}
