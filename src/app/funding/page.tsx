import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/session";
import {PublicShell} from "@/components/public/public-shell";
import {FundingPage} from "@/components/public/funding-page";
export const metadata={title:"Funding"};
export default async function Page({searchParams}:{searchParams:Promise<{transaction?:string;returned?:string}>}){
  const user=await getCurrentUser();
  const {transaction,returned}=await searchParams;
  if(!user)redirect("/login?next="+encodeURIComponent("/funding"));
  if(user.status!=="active")redirect("/login?reason=blocked");
  return <PublicShell user={user}><section className="rokto-enter mx-auto max-w-7xl px-5 sm:px-8 py-12"><FundingPage transaction={typeof transaction==="string"?transaction:""} returned={typeof returned==="string"?returned:""}/></section></PublicShell>;
}
