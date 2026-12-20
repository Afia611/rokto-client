import { redirect } from "next/navigation";

/** Legacy Phase 1 path kept as a permanent redirect to the renamed page. */
export default function UsersRedirectPage() {
  redirect("/dashboard/all-users");
}
