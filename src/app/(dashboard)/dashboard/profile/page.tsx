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
        description="Your profile is read-only by default. Choose Edit profile to update your name, avatar, blood group, Bangladesh district/upazila and, for donors, your donation availability and directory listing preference. Email, role and status stay server-managed."
      />
      <ProfileForm user={user} />
    </div>
  );
}
