import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Droplet, HeartHandshake, MapPin, ShieldCheck, UserRoundPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { PublicShell } from "@/components/public/public-shell";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { ContactForm } from "@/components/public/contact-form";
import { Button } from "@/components/ui/button";
import { BLOOD_GROUPS } from "@/lib/blood";

const steps = [
  { icon: UserRoundPlus, title: "Join your community", text: "Create a donor account and choose whether to list yourself in the donor directory." },
  { icon: MapPin, title: "Find the right request", text: "Search by blood group and location, or browse open requests for blood." },
  { icon: HeartHandshake, title: "Coordinate your donation", text: "Confirm a commitment and arrange your visit with the requester and healthcare team." },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const phone = process.env.ROKTO_CONTACT_PHONE?.trim();
  const active = user?.status === "active";
  return <PublicShell user={user}>
    <ScrollReveal />
    <section className="mx-auto max-w-7xl px-5 sm:px-8 pt-12 pb-14 lg:pt-20 lg:pb-20 grid lg:grid-cols-[1fr_1fr] gap-9 lg:gap-14 items-center">
      <div className="rokto-stagger">
        <p className="text-primary font-semibold text-sm flex items-center gap-2"><Droplet aria-hidden="true" className="size-4" /> A blood donation network for Bangladesh</p>
        <h1 className="font-display tracking-tight text-5xl sm:text-6xl xl:text-7xl leading-[1.04] mt-5">Be the reason someone <span className="text-primary">gets another chance.</span></h1>
        <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed">Find a blood donor, respond to a request, or register to help your community. Rokto brings people together when blood is needed.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Button asChild size="lg" className="h-12 px-5"><Link href={active ? "/dashboard" : "/register"}>{active ? "Go to dashboard" : "Join as a donor"}<ArrowRight className="size-4" /></Link></Button>
          <Button asChild variant="outline" size="lg" className="h-12 px-5"><Link href="/search">Search donors</Link></Button>
        </div>
        <p className="mt-6 text-sm text-muted-foreground flex items-start gap-2 max-w-lg"><ShieldCheck className="size-4 shrink-0 mt-0.5 text-success" /> Donation eligibility is determined by a qualified healthcare professional.</p>
      </div>
      <div className="relative min-w-0 rokto-enter rokto-hero-media">
        <div className="relative overflow-hidden rounded-3xl bg-secondary aspect-[5/4] sm:aspect-[3/2] lg:aspect-[5/4]">
          <Image src="/rokto-hero.webp" alt="Illustration of a Bangladeshi donor talking with a healthcare professional in a blood donation clinic" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-center rokto-hero-image" loading="eager" fetchPriority="high" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/50 to-transparent" />
          <span className="absolute top-4 right-4 rounded-md bg-ink/75 px-2 py-1 text-xs text-white">Illustrative image</span>
        </div>
        <div className="relative rokto-hero-caption -mt-8 mx-3 sm:mx-6 rounded-2xl bg-primary text-primary-foreground p-5 sm:p-6 shadow-xl flex items-center gap-4">
          <div className="size-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0"><HeartHandshake className="size-7" /></div>
          <div className="min-w-0"><p className="font-display text-2xl">A little time. A meaningful difference.</p><Link href="/donation-requests" className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 mt-1">Browse open requests <ArrowRight className="size-4" /></Link></div>
        </div>
      </div>
    </section>

    <section className="bg-ink text-cream" aria-labelledby="blood-groups">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-9 md:py-11 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-center gap-7">
        <div data-rokto-reveal><h2 id="blood-groups" className="font-display text-3xl sm:text-4xl">Every blood group matters.</h2><p className="text-cream/75 text-sm mt-2">Select a group, then choose a district and upazila.</p></div>
        <div data-rokto-reveal="stagger" className="grid grid-cols-4 sm:grid-cols-8 gap-2">{BLOOD_GROUPS.map(group => <Link key={group} href={"/search?bloodGroup=" + encodeURIComponent(group)} aria-label={`Search donors with blood group ${group}`} className="rokto-group-link rounded-xl border border-cream/30 text-center py-3 text-lg font-display hover:bg-cream hover:text-primary focus-visible:outline-2 focus-visible:outline-cream transition-colors">{group}</Link>)}</div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16 lg:py-20" aria-labelledby="how-rokto-works">
      <div data-rokto-reveal className="max-w-2xl"><h2 id="how-rokto-works" className="font-display text-4xl sm:text-5xl tracking-tight">From connection to care.</h2><p className="mt-4 text-muted-foreground leading-relaxed">Three simple steps to coordinate a donation responsibly.</p></div>
      <div data-rokto-reveal="stagger" className="grid md:grid-cols-3 gap-5 mt-9">{steps.map(({ icon: Icon, title, text }) => <article key={title} className="rokto-lift rounded-2xl border border-border bg-card p-6 lg:p-8 flex flex-col items-start transition-colors hover:border-primary/40"><div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Icon className="size-6" /></div><h3 className="font-display text-2xl mt-5">{title}</h3><p className="mt-3 leading-relaxed text-muted-foreground text-sm">{text}</p></article>)}</div>
      <div data-rokto-reveal className="mt-8"><Button asChild variant="outline" size="lg" className="h-11 px-5"><Link href={active ? "/dashboard" : "/register"}>{active ? "Visit your dashboard" : "Create a donor account"}<ArrowRight className="size-4" /></Link></Button></div>
    </section>

    <section className="border-y border-border bg-card py-14" aria-labelledby="guide-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 flex flex-col md:flex-row gap-8 md:items-center md:justify-between"><div data-rokto-reveal className="max-w-2xl"><p className="flex items-center gap-2 text-sm font-semibold text-primary"><ShieldCheck className="size-4" /> Rokto Guide</p><h2 id="guide-title" className="font-display text-4xl mt-3 tracking-tight">Donate with confidence, not guesswork.</h2><p className="mt-4 text-muted-foreground leading-relaxed">Ask the bilingual Rokto Guide about preparing for a donation, the process and aftercare. It provides general education, not personal medical advice.</p><p className="mt-3 text-sm text-muted-foreground">Use the Ask Rokto Guide button on this page to get started.</p></div><div data-rokto-reveal className="rokto-lift rounded-2xl border border-border bg-background p-6 md:max-w-xs"><h3 className="font-semibold">Need blood?</h3><p className="text-sm text-muted-foreground mt-2 leading-relaxed">Browse open requests or create a request from your donor dashboard.</p><Button asChild size="lg" className="h-11 px-4 mt-4"><Link href="/donation-requests">View donation requests <ArrowRight className="size-4" /></Link></Button></div></div>
    </section>

    <section id="contact" className="mx-auto max-w-7xl px-5 sm:px-8 py-16 lg:py-20 grid lg:grid-cols-2 gap-10 items-start scroll-mt-6">
      <div data-rokto-reveal><h2 className="font-display text-4xl sm:text-5xl">Get in touch.</h2><p className="text-muted-foreground mt-4 max-w-md leading-relaxed">Questions about Rokto, your account, or coordinating donation requests? Send us a message through the form.</p><div className="mt-6"><p className="font-semibold">Contact number</p>{phone ? <a className="text-primary" href={"tel:" + phone.replace(/[^+\d]/g, "")}>{phone}</a> : <p className="text-muted-foreground text-sm">Phone support is not configured yet. Please use the contact form.</p>}</div></div>
      <div data-rokto-reveal className="min-w-0"><ContactForm /></div>
    </section>
  </PublicShell>;
}
