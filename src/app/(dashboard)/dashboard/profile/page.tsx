import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "My profile",
};

export default async function ProfilePage() {
  const user = await requireActiveUser();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Account"
        title="My profile"
        description="Keep your donor details accurate. Everything here is yours to edit, except the fields the server owns."
      />
      <ProfileForm user={user} />
    </div>
  );
}
