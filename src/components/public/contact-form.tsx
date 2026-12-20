"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { publicApiFetch, getErrorMessage } from "@/lib/api";

export function ContactForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true); setMessage(""); setSuccess(false);
    try {
      await publicApiFetch("/api/public/contact", {method:"POST", body:{name:data.get("name"),email:data.get("email"),message:data.get("message")}, timeoutMs:15000});
      form.reset(); setSuccess(true); setMessage("Your message has been received. Thank you.");
    } catch (error) {setMessage(getErrorMessage(error));} finally {setPending(false);}
  }
  return <form onSubmit={submit} className="space-y-4 bg-card border border-border rounded-2xl p-5 sm:p-8">
    <div><label htmlFor="contact-name" className="text-sm font-semibold">Name</label><Input id="contact-name" name="name" required minLength={2} maxLength={80} className="mt-1.5 h-11"/></div>
    <div><label htmlFor="contact-email" className="text-sm font-semibold">Email address</label><Input id="contact-email" name="email" type="email" required maxLength={254} className="mt-1.5 h-11"/></div>
    <div><label htmlFor="contact-message" className="text-sm font-semibold">Message</label><Textarea id="contact-message" name="message" required minLength={10} maxLength={1500} rows={5} className="mt-1.5" placeholder="How can we help?"/></div>
    <p className="text-xs text-muted-foreground">Do not include private medical records. This inbox is not monitored for emergencies.</p>
    <Button className="w-full h-11" disabled={pending}>{pending ? "Sending…" : "Send message"}</Button>
    {message && <p role="status" className={success ? "text-sm text-green-700" : "text-sm text-destructive"}>{message}</p>}
  </form>;
}
