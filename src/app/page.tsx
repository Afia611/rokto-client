import Link from "next/link";
import { ArrowRight, Droplet, HeartHandshake, MapPin, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { PublicShell } from "@/components/public/public-shell";
import { ContactForm } from "@/components/public/contact-form";
import { Button } from "@/components/ui/button";
import { BLOOD_GROUPS } from "@/lib/blood";

export default async function HomePage() {
  const user = await getCurrentUser();
  const phone = process.env.ROKTO_CONTACT_PHONE?.trim();
  return <PublicShell user={user}>
    <section className="mx-auto max-w-7xl px-5 sm:px-8 pt-14 pb-12 lg:pt-24 grid lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center">
      <div>
        <p className="text-primary font-semibold text-sm flex items-center gap-2"><Droplet className="size-4"/> Built for Bangladesh</p>
        <h1 className="font-display tracking-tight text-5xl sm:text-6xl lg:text-7xl leading-[1.03] mt-5">Be the reason someone <span className="text-primary">gets another chance.</span></h1>
        <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed">Find a blood donor, respond to a request, or register to help your community. Rokto connects people who need blood with those willing to give.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Button asChild size="lg"><Link href={user?.status === "active" ? "/dashboard" : "/register"}>{user?.status === "active" ? "Go to dashboard" : "Join as a donor"}<ArrowRight className="size-4"/></Link></Button>
          <Button asChild variant="outline" size="lg"><Link href="/search">Search donors</Link></Button>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Donation eligibility is determined by a qualified healthcare professional.</p>
      </div>
      <div className="rounded-3xl bg-primary text-primary-foreground p-7 sm:p-10 shadow-xl">
        <p className="font-display text-3xl sm:text-4xl">Every blood group matters.</p>
        <p className="mt-3 opacity-85 text-sm">Choose a blood group to start finding donors in your area.</p>
        <div className="grid grid-cols-4 gap-2 sm:gap-3 mt-7">
          {BLOOD_GROUPS.map(group=><Link key={group} href={"/search?bloodGroup="+encodeURIComponent(group)} className="border border-white/30 rounded-xl text-center py-5 text-xl font-display hover:bg-white hover:text-primary transition-colors">{group}</Link>)}
        </div>
        <Link href="/donation-requests" className="mt-8 flex items-center justify-between border-t border-white/30 pt-5 font-semibold text-sm">Browse open blood requests <ArrowRight className="size-4"/></Link>
      </div>
    </section>
    <section className="border-y border-border bg-card py-16" aria-labelledby="featured">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="featured" className="font-display text-4xl tracking-tight">Help where it matters.</h2>
        <div className="grid sm:grid-cols-3 gap-5 mt-8">
          {[
            {icon:MapPin,title:"Find donors near you",body:"Search by blood group, district and upazila. See donors who have chosen to appear in the directory.",href:"/search",label:"Search donors"},
            {icon:HeartHandshake,title:"Respond to a request",body:"Browse pending requests, review details securely, and confirm a commitment when you can help.",href:"/donation-requests",label:"View requests"},
            {icon:ShieldCheck,title:"Donate responsibly",body:"Use Rokto Guide to learn about preparation and aftercare. Screening by a qualified professional comes first.",href:"/register",label:"Join the community"}
          ].map(({icon:Icon,title,body,href,label})=><article key={title} className="flex flex-col rounded-2xl border border-border bg-background p-6"><Icon className="size-8 text-primary"/><h3 className="font-display text-2xl mt-5">{title}</h3><p className="mt-3 text-muted-foreground leading-relaxed text-sm flex-1">{body}</p><Link href={href} className="mt-5 font-semibold text-primary inline-flex gap-2 items-center">{label}<ArrowRight className="size-4"/></Link></article>)}
        </div>
      </div>
    </section>
    <section id="contact" className="mx-auto max-w-7xl px-5 sm:px-8 py-16 grid lg:grid-cols-2 gap-10 items-start scroll-mt-6">
      <div><h2 className="font-display text-4xl">Get in touch.</h2><p className="text-muted-foreground mt-4 max-w-md leading-relaxed">Questions about Rokto, your account, or coordinating donation requests? Send us a message through the form.</p><div className="mt-6"><p className="font-semibold">Contact number</p>{phone ? <a className="text-primary" href={"tel:"+phone.replace(/[^+\d]/g,"")}>{phone}</a> : <p className="text-muted-foreground text-sm">Phone support is not configured yet. Please use the contact form.</p>}</div></div>
      <ContactForm/>
    </section>
  </PublicShell>;
}
