import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { DonationRequestsBrowser } from "@/components/dashboard/donation-requests-browser";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "My Donation Requests",
};

export default async function MyDonationRequestsPage() {
  const user = await requireActiveUser();
  const isDonor = user.role === "donor";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Donation requests"
        title="My Donation Requests"
        description="Every blood donation request you have created, newest first. Filter by status, view details, edit, delete, or update an in-progress request."
        actions={
          isDonor ? (
            <Button
              asChild
              className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] hover:bg-crimson-deep"
            >
              <Link href="/dashboard/create-donation-request">
                <FilePlus2 className="size-4" />
                Create donation request
              </Link>
            </Button>
          ) : undefined
        }
      />

      {isDonor ? (
        <DonationRequestsBrowser
          mode="mine"
          viewerRole={user.role}
          currentUserId={user.id}
        />
      ) : (
        <ForbiddenState
          title="Donor access required"
          description="My donation requests are only available to donor accounts. Administrators and volunteers can review every request from the All Blood Donation Requests page."
        />
      )}
    </div>
  );
}
