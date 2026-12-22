import type {Metadata} from "next";
import { PublicShell } from "@/components/public/public-shell";
import { RequestList } from "@/components/public/request-list";
import { getCurrentUser } from "@/lib/session";
export const metadata:Metadata={title:"Blood donation requests"};
export default async function Page(){
  return <PublicShell user={await getCurrentUser()}><section className="rokto-enter max-w-7xl mx-auto px-5 sm:px-8 py-12"><h1 className="font-display text-4xl sm:text-5xl">Blood donation requests</h1><p className="mt-3 mb-8 text-muted-foreground">Open requests from people seeking blood. Sign in for full details and to confirm a donation.</p><RequestList/></section></PublicShell>
}
