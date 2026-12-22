import { PublicShell } from "@/components/public/public-shell";
import { DonorSearch } from "@/components/public/donor-search";
import { getCurrentUser } from "@/lib/session";
import { isBloodGroup } from "@/lib/blood";
export const metadata={title:"Search donors"};
export default async function Page({searchParams}:{searchParams:Promise<{bloodGroup?:string}>}){
  const {bloodGroup}=await searchParams;
  return <PublicShell user={await getCurrentUser()}><section className="rokto-enter max-w-5xl mx-auto px-5 sm:px-8 py-12"><h1 className="font-display text-4xl sm:text-5xl">Find a blood donor</h1><p className="mt-3 mb-8 text-muted-foreground">Select the required blood group and location to find donors who have opted in to the directory.</p><DonorSearch initialGroup={isBloodGroup(bloodGroup)?bloodGroup:""}/></section></PublicShell>;
}
