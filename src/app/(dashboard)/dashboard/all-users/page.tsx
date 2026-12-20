import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { UsersManager } from "@/components/dashboard/users-manager";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "All Users",
};

export default async function AllUsersPage() {
  const user = await requireActiveUser();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="All Users"
        description="Search every account, filter by status, and use the row menu to block, unblock, make someone a volunteer or make them an administrator. Every change is authorized again by the API."
      />
      {user.role === "admin" ? (
        <UsersManager currentUserId={user.id} />
      ) : (
        <ForbiddenState description="The users directory is only available to administrators. If you believe you need access, ask an existing administrator to review your role." />
      )}
    </div>
  );
}
