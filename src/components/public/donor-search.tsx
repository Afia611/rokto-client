"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Download, MapPin, Search } from "lucide-react";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import { DistrictSelectField, UpazilaSelectField } from "@/components/geography-select-fields";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { CardGridSkeleton } from "@/components/public/card-grid-skeleton";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/format";
import { publicApiFetch, getErrorMessage, type Pagination } from "@/lib/api";
import type { BloodGroup } from "@/lib/blood";

type Donor = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  availableForDonation: boolean;
};
type Response = { donors: Donor[]; pagination: Pagination };

export function DonorSearch({ initialGroup = "" }: { initialGroup?: string }) {
  const [bloodGroup, setBloodGroup] = useState(initialGroup);
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [available, setAvailable] = useState(false);
  const [result, setResult] = useState<Response | null>(null);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function search(q: string, page: number) {
    setPending(true);
    setError("");
    setResult(null);
    try {
      setResult(await publicApiFetch<Response>("/api/public/donors?" + q + "&page=" + page, { timeoutMs: 15000 }));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setPending(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!bloodGroup || !district || !upazila) {
      setError("Select a blood group, district and upazila.");
      return;
    }
    const q = new URLSearchParams({ bloodGroup, district, upazila, available: String(available) }).toString();
    setQuery(q);
    void search(q, 1);
  }

  function printResults() {
    if (!result?.donors.length) return;
    window.print();
  }

  return <div>
    <form onSubmit={submit} className="bg-card border border-border rounded-2xl p-5 sm:p-7 space-y-6">
      <fieldset disabled={pending} className="space-y-6 min-w-0">
        <div>
          <p id="search-blood-group" className="text-sm font-semibold mb-2">Blood group</p>
          <BloodGroupPicker name="bloodGroup" value={bloodGroup} onChange={setBloodGroup} disabled={pending} labelledBy="search-blood-group" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <DistrictSelectField id="search-district" value={district} onChange={v => { setDistrict(v); setUpazila(""); }} disabled={pending} />
          <UpazilaSelectField id="search-upazila" district={district} value={upazila} onChange={setUpazila} disabled={pending} />
        </div>
        <div className="flex flex-wrap justify-between items-center gap-4 border-t pt-5">
          <label className="text-sm flex gap-2 items-center"><input type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)} className="accent-primary" /> Available donors only</label>
          <Button disabled={pending} type="submit" size="lg" className="h-11 px-5 w-full sm:w-auto"><Search className="size-4" />{pending ? "Searching…" : "Search donors"}</Button>
        </div>
      </fieldset>
    </form>
    {error && <p role="alert" className="mt-5 text-destructive">{error}</p>}
    {pending && <div className="mt-5"><CardGridSkeleton label="Searching consenting donors…" /></div>}
    {result && <section className="mt-9" aria-label="Search results">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl" role="status">{result.pagination.total} matching donors</h2>
          <p className="text-sm text-muted-foreground mt-2">Availability is self-reported and is not medical eligibility. Create a blood request to coordinate a donation.</p>
        </div>
        {result.donors.length > 0 && <Button variant="outline" size="lg" type="button" className="h-10" onClick={printResults}><Download className="size-4" /> Save results as PDF</Button>}
      </div>
      {result.donors.length === 0 ? <div className="rokto-enter bg-card border border-border rounded-xl mt-5 p-6">
        <p className="font-semibold">No consenting donors match these filters.</p><p className="text-sm mt-2 text-muted-foreground">Try a different location, or browse open blood requests.</p>
        <Button asChild variant="outline" className="mt-4"><Link href="/donation-requests">Browse requests</Link></Button>
      </div> : <div className="rokto-stagger grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {result.donors.map(d => <article key={d.id} className="rokto-lift bg-card border border-border rounded-2xl p-5 flex flex-col gap-4 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="size-12 shrink-0">{d.avatarUrl && <AvatarImage src={d.avatarUrl} alt="" referrerPolicy="no-referrer" />}<AvatarFallback>{getInitials(d.name)}</AvatarFallback></Avatar>
            <h3 className="font-semibold break-words min-w-0 flex-1">{d.name}</h3>
            <span className="shrink-0 rounded-lg bg-primary/10 text-primary font-display text-xl px-3 py-2">{d.bloodGroup}</span>
          </div>
          <p className="text-sm text-muted-foreground flex gap-2 items-start"><MapPin className="size-4 shrink-0 mt-0.5" />{d.upazila}, {d.district}</p>
          <p className="text-xs font-semibold mt-auto flex gap-2 items-center"><span aria-hidden="true" className={`size-2 rounded-full ${d.availableForDonation ? "bg-success" : "bg-muted-foreground"}`} />{d.availableForDonation ? "Available (self-reported)" : "Availability not confirmed"}</p>
        </article>)}
      </div>}
      {result.donors.length > 0 && <div className="flex justify-between items-center mt-6"><Button variant="outline" disabled={result.pagination.page === 1} onClick={() => void search(query, result.pagination.page - 1)}>Previous</Button><span className="text-sm">Page {result.pagination.page} of {result.pagination.totalPages}</span><Button variant="outline" disabled={result.pagination.page >= result.pagination.totalPages} onClick={() => void search(query, result.pagination.page + 1)}>Next</Button></div>}
      {result.donors.length > 0 && <p className="text-xs text-muted-foreground mt-4">PDF export includes this page only. In the print dialog, select Save as PDF. Please use directory information responsibly; availability can change.</p>}
      {result.donors.length > 0 && <div className="rokto-donor-print hidden print:block">
        <h1>Rokto — donor search results</h1>
        <p>{result.donors.length} displayed donors · Page {result.pagination.page} of {result.pagination.totalPages} · {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date())}</p>
        <table>
          <thead><tr><th>Donor</th><th>Blood group</th><th>Location</th><th>Availability</th></tr></thead>
          <tbody>{result.donors.map(d => <tr key={d.id}><td>{d.name}</td><td>{d.bloodGroup}</td><td>{d.upazila}, {d.district}</td><td>{d.availableForDonation ? "Self-reported available" : "Not confirmed"}</td></tr>)}</tbody>
        </table>
        <p>Directory opt-in records only. Availability is self-reported, not a medical clearance, and can change. Coordinate through Rokto. Do not redistribute this directory.</p>
      </div>}
    </section>}
  </div>;
}
