import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { CommitmentsBrowser } from "@/components/dashboard/commitments-browser";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "My Donations",
};

export default async function MyDonationsPage() {
  const user = await requireActiveUser();
  const isDonor = user.role === "donor";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Donation commitments"
        title="My Donations"
        description="Blood donation requests you have accepted. Review the recipient, hospital, location and schedule, filter by status, or download a calendar file for your appointment."
      />

      {isDonor ? (
        <CommitmentsBrowser />
      ) : (
        <ForbiddenState
          title="Donor access required"
          description="Donation commitments are only available to donor accounts. Administrators and volunteers can review all requests from All Blood Donation Requests."
          showBack={false}
        />
      )}
    </div>
  );
}
