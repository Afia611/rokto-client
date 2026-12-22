"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { CardGridSkeleton } from "@/components/public/card-grid-skeleton";
import { Button } from "@/components/ui/button";
import { getErrorMessage, publicApiFetch, type Pagination, type PublicDonationShareRecord } from "@/lib/api";
import { formatLocalDate, formatLocalTime } from "@/lib/format";
import { useRequestShare } from "@/hooks/use-request-share";
type RequestCard = PublicDonationShareRecord & {recipientName:string;donationTime:string};
type Response = {requests:RequestCard[]; pagination:Pagination};
export function RequestList() {
  const [page,setPage]=useState(1);
  const [reload,setReload]=useState(0);
  const [result,setResult]=useState<{key:string;data?:Response;error?:string}>();
  const key=page+"-"+reload;
  const {share,sharingId}=useRequestShare();
  useEffect(()=>{
    const controller=new AbortController();
    publicApiFetch<Response>("/api/public/donation-requests?page="+page,{signal:controller.signal,timeoutMs:15000}).then(data=>{if(!controller.signal.aborted)setResult({key,data})}).catch(error=>{if(!controller.signal.aborted)setResult({key,error:getErrorMessage(error)})});
    return ()=>controller.abort();
  },[page,key]);
  const current=result?.key===key?result:undefined;
  if(!current) return <CardGridSkeleton label="Loading requests…" />;
  if(current.error) return <div role="alert" className="space-y-4"><p>{current.error}</p><Button onClick={()=>setReload(v=>v+1)}>Try again</Button></div>;
  const data=current.data!;
  return <div>
    {data.requests.length===0 ? <div className="rokto-enter rounded-2xl border border-border bg-card p-10 text-center"><h2 className="font-display text-2xl">No pending requests right now</h2><p className="mt-2 text-muted-foreground">Check back later or search for available donors.</p><Button asChild className="mt-5"><Link href="/search">Search donors</Link></Button></div> : <div className="rokto-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.requests.map(r=><article key={r.id} className="rokto-lift rounded-2xl border border-border bg-card p-6 flex flex-col min-w-0">
      <div className="flex items-center justify-between"><span className="rounded-xl bg-primary text-primary-foreground font-display text-2xl px-4 py-2">{r.bloodGroup}</span><span className="text-xs font-semibold text-primary">Pending</span></div>
      <h2 className="font-display text-2xl mt-5 break-words">{r.recipientName}</h2>
      <div className="space-y-2 mt-4 text-sm text-muted-foreground flex-1"><p className="flex gap-2"><MapPin className="size-4 shrink-0"/>{r.recipientUpazila}, {r.recipientDistrict}</p><p className="flex gap-2"><CalendarDays className="size-4"/>{formatLocalDate(r.donationDate)}</p><p className="flex gap-2"><Clock className="size-4"/>{formatLocalTime(r.donationTime)} (BD time)</p></div>
      <div className="mt-6 flex flex-wrap gap-2"><Button asChild className="flex-1"><Link href={"/donation-requests/"+r.id}>View details</Link></Button><Button variant="outline" disabled={sharingId===r.id} onClick={()=>void share(r)}>Share</Button></div>
    </article>)}</div>}
    <div className="mt-6 flex items-center justify-between text-sm"><Button variant="outline" disabled={data.pagination.page===1} onClick={()=>setPage(data.pagination.page-1)}>Previous</Button><span>Page {data.pagination.page} of {data.pagination.totalPages}</span><Button variant="outline" disabled={data.pagination.page>=data.pagination.totalPages} onClick={()=>setPage(data.pagination.page+1)}>Next</Button></div>
  </div>;
}
