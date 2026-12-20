import type { Metadata } from "next";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { EditDonationRequestLoader } from "@/components/dashboard/edit-donation-request-loader";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Edit Donation Request",
};

export default async function EditDonationRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;

  const backHref =
    user.role === "donor"
      ? "/dashboard/my-donation-requests"
      : "/dashboard/all-blood-donation-request";
  const backLabel =
    user.role === "donor" ? "Back to my requests" : "Back to all requests";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Donation requests"
        title="Edit Donation Request"
        description="Update the recipient, location, schedule or message. Requester identity, status and donor details are never editable here."
      />

      {user.role === "volunteer" ? (
        <ForbiddenState
          title="Editing isn't available for volunteers"
          description="Volunteers can view requests and update donation status only. Ask the requester or an administrator to edit request details."
          showBack={false}
        />
      ) : (
        <EditDonationRequestLoader
          id={id}
          backHref={backHref}
          backLabel={backLabel}
        />
      )}
    </div>
  );
}
