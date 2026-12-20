"use client";
import {useEffect,useState} from "react";
import {apiFetch,getErrorMessage,type Pagination} from "@/lib/api";
import {Button} from "@/components/ui/button";
import {formatDate} from "@/lib/format";
type Inbox={messages:{id:string;name:string;email:string;message:string;createdAt:string}[];pagination:Pagination};
export function ContactInbox(){
  const [page,setPage]=useState(1);
  const [result,setResult]=useState<{page:number;data?:Inbox;error?:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    apiFetch<Inbox>("/api/public/contact-inbox?page="+page,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setResult({page,data})}).catch(e=>{if(!controller.signal.aborted)setResult({page,error:getErrorMessage(e)})});
    return ()=>controller.abort();
  },[page]);
  if(result?.page!==page)return <p role="status">Loading messages…</p>;
  if(result.error)return <p role="alert">{result.error}</p>;
  const data=result.data!;
  return <div className="space-y-4">
    {data.messages.length===0&&<p className="text-muted-foreground">No contact messages yet.</p>}
    {data.messages.map(m=><article key={m.id} className="bg-card border border-border rounded-xl p-5"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{m.name}</h2><span className="text-xs text-muted-foreground">{formatDate(m.createdAt)}</span></div><p className="text-sm break-all text-muted-foreground">{m.email}</p><p className="mt-4 whitespace-pre-wrap break-words">{m.message}</p></article>)}
    <div className="flex justify-between items-center"><Button variant="outline" disabled={data.pagination.page===1} onClick={()=>setPage(data.pagination.page-1)}>Previous</Button><span>Page {data.pagination.page} of {data.pagination.totalPages}</span><Button variant="outline" disabled={data.pagination.page>=data.pagination.totalPages} onClick={()=>setPage(data.pagination.page+1)}>Next</Button></div>
  </div>;
}
