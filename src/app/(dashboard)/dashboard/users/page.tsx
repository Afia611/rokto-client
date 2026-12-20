import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { UsersManager } from "@/components/dashboard/users-manager";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Users",
};

export default async function UsersPage() {
  const user = await requireActiveUser();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Review accounts, adjust roles and control access. Every change is authorized again by the API before it is saved."
      />
      {user.role === "admin" ? (
        <UsersManager currentUserId={user.id} />
      ) : (
        <ForbiddenState description="The users directory is only available to administrators. If you believe you need access, ask an existing administrator to review your role." />
      )}
    </div>
  );
}
