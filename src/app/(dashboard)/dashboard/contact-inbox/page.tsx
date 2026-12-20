import {requireActiveUser} from "@/lib/session";
import {ContactInbox} from "@/components/dashboard/contact-inbox";
import {ForbiddenState} from "@/components/dashboard/forbidden-state";
export const metadata={title:"Contact inbox"};
export default async function Page(){
  const user=await requireActiveUser();
  if(user.role!=="admin")return <ForbiddenState title="Access restricted" description="Only administrators can read messages." />;
  return <section><h1 className="font-display text-3xl mb-2">Contact inbox</h1><p className="text-muted-foreground mb-6">Messages submitted from the homepage.</p><ContactInbox/></section>
}
