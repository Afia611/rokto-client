import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/session";
import {PublicShell} from "@/components/public/public-shell";
import {RequestDetail} from "@/components/public/request-detail";
export const metadata={title:"Donation request details"};
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const user=await getCurrentUser();
  if(!user) redirect("/login?next="+encodeURIComponent("/donation-requests/"+id));
  if(user.status!=="active") redirect("/login?reason=blocked");
  return <PublicShell user={user}><section className="rokto-enter max-w-4xl mx-auto px-5 sm:px-8 py-10"><RequestDetail id={id} user={user}/></section></PublicShell>;
}
