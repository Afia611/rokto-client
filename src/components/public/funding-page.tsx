"use client";
import {useEffect,useState,type FormEvent} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogTrigger} from "@/components/ui/alert-dialog";
import {apiFetch,getErrorMessage,type Pagination} from "@/lib/api";
import {formatDate} from "@/lib/format";
type Fund={id:string;name:string;amount:number;currency:string;paidAt:string};
type Funds={funds:Fund[];pagination:Pagination};
type Transaction={id:string;status:"pending"|"review"|"paid";amount:number;currency:string;paidAt:string|null};
const money=(amount:number)=>"৳"+amount.toLocaleString("en-BD");
export function FundingPage({transaction,returned}:{transaction:string;returned:string}){
  const [page,setPage]=useState(1);
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState<{key:string;data?:Funds;error?:string}>();
  const [payment,setPayment]=useState<{data?:Transaction;error?:string}>();
  const [open,setOpen]=useState(false);
  const [amount,setAmount]=useState("500");
  const [phone,setPhone]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const key=page+"-"+refresh;
  useEffect(()=>{
    const controller=new AbortController();
    apiFetch<Funds>("/api/funding?page="+page,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setResult({key,data})}).catch(e=>{if(!controller.signal.aborted)setResult({key,error:getErrorMessage(e)})});
    return ()=>controller.abort();
  },[page,key]);
  useEffect(()=>{
    if(!/^RK[a-f0-9]{24}$/.test(transaction))return;
    const controller=new AbortController();
    apiFetch<{transaction:Transaction}>("/api/funding/transaction/"+transaction,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setPayment({data:data.transaction})}).catch(e=>{if(!controller.signal.aborted)setPayment({error:getErrorMessage(e)})});
    return ()=>controller.abort();
  },[transaction,refresh]);
  async function checkout(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setPending(true);setError("");
    try{
      const response=await apiFetch<{checkoutUrl:string}>("/api/funding/checkout",{method:"POST",body:{amount:Number(amount),phone}});
      if(new URL(response.checkoutUrl).origin!=="https://sandbox.sslcommerz.com")throw new Error("Invalid payment destination.");
      window.location.assign(response.checkoutUrl);
    }catch(e){setError(getErrorMessage(e));setPending(false);}
  }
  const current=result?.key===key?result:undefined;
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4 mb-8"><div><h1 className="font-display text-4xl sm:text-5xl">Community funding</h1><p className="mt-3 text-muted-foreground max-w-xl">Support the Rokto donation network. All contributions here are simulated for the demonstration — no real money is collected.</p></div>
      <AlertDialog open={open} onOpenChange={v=>{if(!pending){setOpen(v);setError("")}}}><AlertDialogTrigger asChild><Button size="lg">Give fund</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Give sandbox funding</AlertDialogTitle><AlertDialogDescription>You will be redirected to the secure SSLCOMMERZ test checkout. Your name is displayed in the funding list after verification.</AlertDialogDescription></AlertDialogHeader>
        <form onSubmit={checkout} className="space-y-4">
          <div><label htmlFor="fund-amount" className="text-sm font-semibold">Amount (BDT)</label><Input id="fund-amount" type="number" min={10} max={500000} step={1} required value={amount} onChange={e=>setAmount(e.target.value)} /></div>
          <div className="flex gap-2 flex-wrap">{[100,500,1000].map(n=><Button type="button" key={n} variant="outline" onClick={()=>setAmount(String(n))}>৳{n}</Button>)}</div>
          <div><label htmlFor="fund-phone" className="text-sm font-semibold">Phone (required by payment gateway)</label><Input id="fund-phone" type="tel" required pattern="\+?[0-9]{10,15}" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Test phone number"/></div>
          {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel><Button type="submit" disabled={pending}>{pending?"Opening checkout…":"Continue to sandbox"}</Button></AlertDialogFooter>
        </form>
      </AlertDialogContent></AlertDialog>
    </div>
    {returned&&<div role="status" className="bg-card border border-border rounded-xl p-5 mb-6">
      <h2 className="font-semibold">{payment?.data?.status==="paid"?"Payment verified":payment?.data?.status==="review"?"Payment held for review":returned==="cancel"?"Checkout canceled":returned==="fail"?"Checkout unsuccessful":"Checking payment status"}</h2>
      {payment?.data?.status==="paid"?<p className="mt-2 text-sm">Your {money(payment.data.amount)} test contribution has been recorded.</p>:<p className="mt-2 text-sm text-muted-foreground">{payment?.error??"No verified payment has been recorded yet. Refresh to check the server status."}</p>}
      <Button variant="outline" className="mt-3" onClick={()=>setRefresh(v=>v+1)}>Refresh status</Button>
    </div>}
    <div className="bg-card rounded-2xl border border-border overflow-hidden"><div className="p-5 border-b border-border"><h2 className="font-display text-2xl">Verified sandbox contributions</h2><p className="text-sm text-muted-foreground mt-1">Payments appear here only after server-side validation.</p></div>
      {!current?<p role="status" className="p-6">Loading funding…</p>:current.error?<div role="alert" className="p-6">{current.error}<Button className="ml-3" variant="outline" onClick={()=>setRefresh(v=>v+1)}>Retry</Button></div>:<>
        <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-muted"><tr><th className="p-4">Contributor</th><th className="p-4">Amount</th><th className="p-4">Funding date</th></tr></thead><tbody>{current.data!.funds.map(f=><tr className="border-t border-border" key={f.id}><td className="p-4 font-semibold">{f.name}</td><td className="p-4">{money(f.amount)}</td><td className="p-4">{formatDate(f.paidAt)}</td></tr>)}</tbody></table></div>
        {!current.data!.funds.length&&<p className="p-6 text-muted-foreground">No verified sandbox contributions yet. Be the first to test a donation.</p>}
        <div className="p-4 flex justify-between items-center"><Button variant="outline" disabled={current.data!.pagination.page===1} onClick={()=>setPage(current.data!.pagination.page-1)}>Previous</Button><span className="text-sm">Page {current.data!.pagination.page} of {current.data!.pagination.totalPages}</span><Button variant="outline" disabled={current.data!.pagination.page>=current.data!.pagination.totalPages} onClick={()=>setPage(current.data!.pagination.page+1)}>Next</Button></div>
      </>}
    </div>
  </>;
}
