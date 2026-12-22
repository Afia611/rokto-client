"use client";
import {useEffect,useState} from "react";
import {apiFetch,getErrorMessage} from "@/lib/api";
import {Button} from "@/components/ui/button";
type Period="daily"|"weekly"|"monthly";
type Data={period:Period;buckets:{label:string;count:number}[];statuses:{status:string;count:number}[]};
export function Analytics(){
  const [period,setPeriod]=useState<Period>("daily");
  const [result,setResult]=useState<{period:Period;data?:Data;error?:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    apiFetch<Data>("/api/dashboard/analytics?period="+period,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setResult({period,data})}).catch(e=>{if(!controller.signal.aborted)setResult({period,error:getErrorMessage(e)})});
    return ()=>controller.abort();
  },[period]);
  const current=result?.period===period?result:undefined;
  const data=current?.data;
  const max=Math.max(1,...(data?.buckets.map(b=>b.count)??[]));
  const total=data?.statuses.reduce((n,s)=>n+s.count,0)??0;
  return <div className="rokto-stagger grid gap-5 xl:grid-cols-[1.6fr_1fr]">
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="font-display text-2xl">Donation request trends</h2><div className="flex flex-wrap gap-1">{(["daily","weekly","monthly"] as const).map(p=><Button key={p} size="sm" variant={p===period?"default":"outline"} onClick={()=>setPeriod(p)} className="capitalize">{p}</Button>)}</div></div>
      <p className="text-sm mt-2 text-muted-foreground">Requests created, Bangladesh local time</p>
      {current?.error?<p role="alert" className="mt-5 text-destructive">{current.error}</p>:!data?<p role="status" className="mt-5">Loading chart…</p>:<div className="overflow-x-auto mt-6"><div className="flex items-end gap-3 min-w-[320px] h-52 border-b border-border">{data.buckets.map(b=><div key={b.label} className="flex flex-1 min-w-0 flex-col justify-end items-center h-full gap-1"><span className="text-xs font-semibold">{b.count}</span><div className="rokto-chart-bar bg-primary rounded-t-md w-full max-w-12" style={{height:Math.max(2,b.count/max*145)}}/><span className="min-h-9 text-[10px] text-center text-muted-foreground">{b.label}</span></div>)}</div></div>}
    </section>
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-7"><h2 className="font-display text-2xl">Request status</h2><p className="text-sm text-muted-foreground mt-2">All-time distribution</p>
      {data&&<div className="space-y-4 mt-6">{data.statuses.map(s=><div key={s.status}><div className="flex justify-between text-sm mb-1"><span className="capitalize">{s.status==="inprogress"?"In progress":s.status}</span><span className="font-semibold">{s.count}</span></div><div className="rounded-full bg-muted h-2"><div className="rokto-chart-track h-2 rounded-full bg-primary" style={{width:total?s.count/total*100+"%":"0%"}}/></div></div>)}</div>}
    </section>
  </div>;
}
