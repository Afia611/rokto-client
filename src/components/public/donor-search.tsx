"use client";
import { useState, type FormEvent } from "react";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import { DistrictSelectField, UpazilaSelectField } from "@/components/geography-select-fields";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/format";
import { publicApiFetch, getErrorMessage, type Pagination } from "@/lib/api";
import type { BloodGroup } from "@/lib/blood";
type Donor={id:string;name:string;avatarUrl:string|null;bloodGroup:BloodGroup;district:string;upazila:string;availableForDonation:boolean};
type Response={donors:Donor[];pagination:Pagination};
export function DonorSearch({initialGroup=""}:{initialGroup?:string}){
  const [bloodGroup,setBloodGroup]=useState(initialGroup);
  const [district,setDistrict]=useState("");
  const [upazila,setUpazila]=useState("");
  const [available,setAvailable]=useState(false);
  const [result,setResult]=useState<Response|null>(null);
  const [query,setQuery]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function search(q:string,page:number){
    setPending(true);setError("");setResult(null);
    try {setResult(await publicApiFetch<Response>("/api/public/donors?"+q+"&page="+page,{timeoutMs:15000}));}
    catch(e){setError(getErrorMessage(e));}finally{setPending(false);}
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!bloodGroup||!district||!upazila){setError("Select a blood group, district and upazila.");return;}
    const q=new URLSearchParams({bloodGroup,district,upazila,available:String(available)}).toString();
    setQuery(q);void search(q,1);
  }
  return <div>
    <form onSubmit={submit} className="bg-card border border-border rounded-2xl p-5 sm:p-7 space-y-5">
      <div><p id="search-blood-group" className="text-sm font-semibold mb-2">Blood group</p><BloodGroupPicker name="bloodGroup" value={bloodGroup} onChange={setBloodGroup} labelledBy="search-blood-group"/></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <DistrictSelectField id="search-district" value={district} onChange={v=>{setDistrict(v);setUpazila("")}} disabled={pending}/>
        <UpazilaSelectField id="search-upazila" district={district} value={upazila} onChange={setUpazila} disabled={pending}/>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-4"><label className="text-sm flex gap-2 items-center"><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)} className="accent-primary"/> Available donors only</label><Button disabled={pending} type="submit">{pending?"Searching…":"Search donors"}</Button></div>
    </form>
    {error&&<p role="alert" className="mt-5 text-destructive">{error}</p>}
    {pending&&<p role="status" className="mt-5">Searching consenting donors…</p>}
    {result&&<section className="mt-9"><h2 className="font-display text-3xl">{result.pagination.total} matching donors</h2><p className="text-sm text-muted-foreground mt-2">Availability is self-reported and is not medical eligibility. Create a blood request to coordinate a donation.</p>
      {result.donors.length===0?<p className="bg-card border border-border rounded-xl mt-5 p-6">No consenting donors match these filters. Try a different location or create a request.</p>:<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">{result.donors.map(d=><article key={d.id} className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3"><div className="flex items-center gap-3"><Avatar className="size-12">{d.avatarUrl&&<AvatarImage src={d.avatarUrl} alt="" referrerPolicy="no-referrer"/>}<AvatarFallback>{getInitials(d.name)}</AvatarFallback></Avatar><h3 className="font-semibold break-words">{d.name}</h3><span className="ml-auto text-primary font-display text-xl">{d.bloodGroup}</span></div><p className="text-sm text-muted-foreground">{d.upazila}, {d.district}</p><p className="text-sm font-semibold">{d.availableForDonation?"Available":"Availability not confirmed"}</p></article>)}</div>}
      <div className="flex justify-between items-center mt-6"><Button variant="outline" disabled={result.pagination.page===1} onClick={()=>void search(query,result.pagination.page-1)}>Previous</Button><span className="text-sm">Page {result.pagination.page} of {result.pagination.totalPages}</span><Button variant="outline" disabled={result.pagination.page>=result.pagination.totalPages} onClick={()=>void search(query,result.pagination.page+1)}>Next</Button></div>
    </section>}
  </div>;
}
