"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {AlertDialog,AlertDialogContent,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogCancel,AlertDialogTrigger} from "@/components/ui/alert-dialog";
import {apiFetch,getErrorMessage,type DonationRequestRecord,type DonationRequestResponse} from "@/lib/api";
import {formatLocalDate,formatLocalTime} from "@/lib/format";
import type {AppUser} from "@/lib/types";
export function RequestDetail({id,user}:{id:string;user:AppUser}){
  const [record,setRecord]=useState<DonationRequestRecord|null>(null);
  const [error,setError]=useState("");
  const [dialog,setDialog]=useState(false);
  const [pending,setPending]=useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    apiFetch<DonationRequestResponse>("/api/donation-requests/browse/"+encodeURIComponent(id),{signal:controller.signal}).then(({request})=>{if(!controller.signal.aborted)setRecord(request)}).catch(e=>{if(!controller.signal.aborted)setError(getErrorMessage(e))});
    return ()=>controller.abort();
  },[id,reload]);
  async function accept(){
    setPending(true);setError("");
    try{
      const {request}=await apiFetch<DonationRequestResponse>("/api/donation-requests/"+encodeURIComponent(id)+"/accept",{method:"POST"});
      setRecord(request);setDialog(false);setConfirmed(true);
    }catch(e){setError(getErrorMessage(e));}finally{setPending(false);}
  }
  return <div>
    <Link href="/donation-requests" className="text-primary text-sm font-semibold">← All donation requests</Link>
    {!dialog&&error&&<div role="alert" className="mt-5 p-4 rounded-lg border border-destructive text-destructive">{error}<Button variant="outline" className="ml-3" onClick={()=>{setError("");setReload(v=>v+1)}}>Refresh</Button></div>}
    {!record&&!error&&<p role="status" className="mt-6">Loading request…</p>}
    {record&&<div className="rokto-enter bg-card border border-border rounded-2xl p-6 sm:p-9 mt-5">
      <div className="flex flex-wrap justify-between gap-3 items-center"><span className="font-display text-3xl bg-primary text-primary-foreground rounded-xl px-4 py-3">{record.bloodGroup}</span><span className="capitalize font-semibold">{record.status==="inprogress"?"In progress":record.status}</span></div>
      <h1 className="font-display text-4xl mt-5">Blood request for {record.recipientName}</h1>
      <dl className="mt-7 grid sm:grid-cols-2 gap-5">
        {[["Requester",record.requesterName],["Requester email",record.requesterEmail],["Recipient",record.recipientName],["District",record.recipientDistrict],["Upazila",record.recipientUpazila],["Hospital",record.hospitalName],["Address",record.fullAddress],["Blood group",record.bloodGroup],["Donation date",formatLocalDate(record.donationDate)],["Donation time",formatLocalTime(record.donationTime)+" (BD time)"]].map(([label,value])=><div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-semibold break-words mt-1">{value}</dd></div>)}
      </dl>
      <div className="border-t border-border mt-7 pt-5"><h2 className="font-semibold">Request message</h2><p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{record.requestMessage}</p></div>
      {confirmed?<div role="status" className="mt-7 rounded-xl p-4 bg-muted"><p className="font-semibold">Donation commitment confirmed.</p><Button asChild className="mt-3"><Link href="/dashboard/my-donations">My donations</Link></Button></div>:
      record.status==="pending"&&user.role==="donor"&&record.requesterId!==user.id?<AlertDialog open={dialog} onOpenChange={value=>{if(!pending)setDialog(value)}}>
        <AlertDialogTrigger asChild><Button className="mt-7">Donate</Button></AlertDialogTrigger>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirm your donation commitment</AlertDialogTitle><AlertDialogDescription>Confirm that you intend to donate. A healthcare professional must determine your eligibility before donation.</AlertDialogDescription></AlertDialogHeader>
          <div className="space-y-3"><label className="block text-sm">Donor name<Input readOnly value={user.name}/></label><label className="block text-sm">Donor email<Input readOnly value={user.email}/></label>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}</div>
          <AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel><Button disabled={pending} onClick={()=>void accept()}>{pending?"Confirming…":"Confirm donation"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>:<p className="mt-7 text-sm text-muted-foreground">{record.status!=="pending"?"This request is no longer open.":user.role!=="donor"?"Only active donor accounts can accept requests.":"You cannot accept your own request."}</p>}
    </div>}
  </div>;
}
