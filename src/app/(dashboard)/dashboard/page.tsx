import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Analytics } from "@/components/dashboard/analytics";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { DonorRecentRequests } from "@/components/dashboard/donor-recent-requests";
import { MatchingRequests } from "@/components/dashboard/matching-requests";
import { getFirstName } from "@/lib/format";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const user = await requireActiveUser();
  const firstName = getFirstName(user.name);

  if (user.role === "donor") {
    return (
      <div className="space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
              Donor workspace
            </p>
            <h1 className="mt-2 font-display text-[2rem] leading-[1.12] font-medium tracking-tight text-foreground sm:text-[2.5rem]">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted-foreground">
              Browse pending requests matching your blood group, track the
              requests you created, and review the donations you have accepted.
            </p>
          </div>
          <Button
            asChild
            className="h-10 w-fit rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] hover:bg-crimson-deep"
          >
            <Link href="/dashboard/create-donation-request">
              <FilePlus2 className="size-4" />
              Create donation request
            </Link>
          </Button>
        </header>

        <MatchingRequests
          role={user.role}
          currentUserId={user.id}
          bloodGroup={user.bloodGroup}
        />

        <DonorRecentRequests role={user.role} currentUserId={user.id} />
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
          {isAdmin ? "Administration" : "Volunteer workspace"}
        </p>
        <h1 className="mt-2 font-display text-[2rem] leading-[1.12] font-medium tracking-tight text-foreground sm:text-[2.5rem]">
          Welcome back, {firstName}.
        </h1>
        <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted-foreground">
          {isAdmin
            ? "Here is the live pulse of the Rokto network. Review donor accounts and blood donation requests from the sidebar."
            : "Here is the live pulse of blood donation requests. Open the request queue to review requests and update their status."}
        </p>
      </header>

      <DashboardStats />
      <Analytics />
    </div>
  );
}
