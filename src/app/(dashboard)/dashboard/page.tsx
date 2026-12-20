import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Droplet,
  HeartHandshake,
  Info,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/blood";
import { formatDate, getFirstName } from "@/lib/format";
import { requireActiveUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Overview",
};

const VOLUNTEER_NOTES = [
  {
    title: "Be the first point of contact",
    body: "Welcome donors when they arrive at a drive and help them feel confident before they give.",
  },
  {
    title: "Keep details accurate",
    body: "When a donor moves district or changes their blood group, guide them to update their profile.",
  },
  {
    title: "Escalate early",
    body: "Flag anything urgent or unusual to an administrator so it can be handled safely and quickly.",
  },
];

export default async function DashboardPage() {
  const user = await requireActiveUser();
  const firstName = getFirstName(user.name);
  const location = [user.upazila, user.district].filter(Boolean).join(", ");
  const profileMissing = !user.bloodGroup || !user.district || !user.upazila;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
            Overview
          </p>
          <h1 className="mt-2 font-display text-[2rem] leading-[1.12] font-medium tracking-tight text-foreground sm:text-[2.5rem]">
            Good to see you, {firstName}.
          </h1>
          <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted-foreground">
            This is your {ROLE_LABELS[user.role].toLowerCase()} workspace.{" "}
            {ROLE_DESCRIPTIONS[user.role]}
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          className="h-10 w-fit rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
        >
          <Link href="/dashboard/profile">
            <Pencil className="size-3.5" />
            Edit profile
          </Link>
        </Button>
      </header>

      {profileMissing ? (
        <div className="flex flex-col gap-3 rounded-xl border border-warning/25 bg-warning-soft px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 size-4 shrink-0 text-warning" />
            <p className="text-sm leading-relaxed text-foreground/80">
              Your profile is missing a few details. A complete blood group and
              location help the network reach the right people.
            </p>
          </div>
          <Link
            href="/dashboard/profile"
            className="shrink-0 text-sm font-semibold text-warning underline-offset-4 hover:underline"
          >
            Complete profile
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Profile snapshot */}
        <section
          aria-labelledby="profile-card-title"
          className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 right-0 h-28 w-28 rounded-bl-[3rem] bg-primary/[0.045]"
          />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.68rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Profile at a glance
              </p>
              <h2
                id="profile-card-title"
                className="mt-1.5 font-display text-[1.7rem] leading-snug font-medium text-foreground"
              >
                Your donor details
              </h2>
            </div>
            <Droplet
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-primary"
              strokeWidth={1.8}
            />
          </div>

          <div className="relative mt-8 flex flex-col gap-7 sm:flex-row sm:items-center">
            <div className="flex size-28 shrink-0 flex-col items-center justify-center rounded-2xl bg-crimson-deep text-cream shadow-[0_12px_30px_-18px_rgba(111,19,34,0.8)]">
              <span className="text-[0.58rem] font-bold tracking-[0.2em] text-cream/60 uppercase">
                Blood group
              </span>
              <span className="mt-1.5 font-display text-[2.5rem] leading-none font-semibold">
                {user.bloodGroup ?? "—"}
              </span>
            </div>

            <dl className="grid min-w-0 flex-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <UserRound aria-hidden="true" className="size-3.5" />
                  Full name
                </dt>
                <dd className="mt-1.5 truncate text-[0.95rem] font-semibold text-foreground">
                  {user.name}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <Mail aria-hidden="true" className="size-3.5" />
                  Email
                </dt>
                <dd
                  className="mt-1.5 truncate text-[0.95rem] font-semibold text-foreground"
                  title={user.email}
                >
                  {user.email}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <Droplet aria-hidden="true" className="size-3.5" />
                  Blood group
                </dt>
                <dd className="mt-1.5 text-[0.95rem] font-semibold text-foreground">
                  {user.bloodGroup ?? "Not set"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <MapPin aria-hidden="true" className="size-3.5" />
                  Location
                </dt>
                <dd className="mt-1.5 truncate text-[0.95rem] font-semibold text-foreground">
                  {location || "Not set"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative mt-8 flex items-start gap-3 rounded-xl bg-muted/70 px-4 py-3.5">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            <p className="text-[0.82rem] leading-relaxed text-muted-foreground">
              Your role and account status are read-only here. Profile changes
              are validated by the API before they are saved.
            </p>
          </div>
        </section>

        {/* Account + role-specific panels */}
        <div className="flex flex-col gap-6">
          <section
            aria-labelledby="account-card-title"
            className="rounded-2xl border border-border bg-card p-6"
          >
            <p className="text-[0.68rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Account
            </p>
            <h2
              id="account-card-title"
              className="mt-1.5 font-display text-[1.4rem] font-medium text-foreground"
            >
              Access and status
            </h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-semibold text-foreground">
                  {ROLE_LABELS[user.role]}
                </dd>
              </div>
              <div className="h-px bg-border/70" />
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusPill status={user.status} />
                </dd>
              </div>
              <div className="h-px bg-border/70" />
              <div className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  Member since
                </dt>
                <dd className="font-semibold text-foreground">
                  {formatDate(user.createdAt)}
                </dd>
              </div>
            </dl>
          </section>

          {user.role === "admin" ? (
            <section className="rounded-2xl border border-border bg-ink p-6 text-sidebar-foreground">
              <div className="flex size-10 items-center justify-center rounded-xl bg-white/[0.07] text-[#F3C6C9]">
                <UsersRound aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </div>
              <h2 className="mt-4 font-display text-[1.35rem] font-medium">
                Manage the network
              </h2>
              <p className="mt-2 text-[0.83rem] leading-relaxed text-sidebar-foreground/60">
                Review accounts, change roles and block or unblock access. The
                server protects the last active administrator.
              </p>
              <Button
                asChild
                className="mt-5 h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Link href="/dashboard/users">
                  Open user management
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            </section>
          ) : null}

          {user.role === "volunteer" ? (
            <section className="rounded-2xl border border-border bg-card p-6">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/[0.07] text-primary">
                <HeartHandshake aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </div>
              <h2 className="mt-4 font-display text-[1.35rem] font-medium text-foreground">
                Volunteer desk
              </h2>
              <p className="mt-2 text-[0.83rem] leading-relaxed text-muted-foreground">
                Your on-ground notes are pinned to this page. Open them from
                the menu whenever you need a quick refresher.
              </p>
              <a
                href="#volunteer-notes"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Jump to volunteer notes
                <ArrowUpRight className="size-3.5" />
              </a>
            </section>
          ) : null}

          {user.role === "donor" ? (
            <section className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-display text-[1.35rem] font-medium text-foreground">
                Donor guidance
              </h2>
              <ul className="mt-4 space-y-3">
                {[
                  "Keep your blood group and location current.",
                  "Use an avatar URL you are comfortable sharing.",
                  "Ask an administrator if your role needs to change.",
                ].map((tip) => (
                  <li
                    key={tip}
                    className="flex items-start gap-2.5 text-[0.83rem] leading-relaxed text-muted-foreground"
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-success"
                    />
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>

      {user.role === "volunteer" ? (
        <section
          id="volunteer-notes"
          aria-labelledby="volunteer-notes-title"
          className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="max-w-2xl">
            <p className="text-[0.68rem] font-bold tracking-[0.2em] text-primary uppercase">
              Volunteer notes
            </p>
            <h2
              id="volunteer-notes-title"
              className="mt-1.5 font-display text-[1.7rem] leading-snug font-medium text-foreground"
            >
              A calm presence on drive day
            </h2>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-muted-foreground">
              A short set of reminders for volunteers. Detailed drive tools
              arrive in a later phase.
            </p>
          </div>
          <ol className="mt-7 grid gap-5 md:grid-cols-3">
            {VOLUNTEER_NOTES.map((note, index) => (
              <li
                key={note.title}
                className="rounded-xl border border-border/80 bg-background/60 p-5"
              >
                <span className="font-display text-sm font-semibold text-primary">
                  0{index + 1}
                </span>
                <h3 className="mt-2 font-display text-[1.1rem] leading-snug font-medium text-foreground">
                  {note.title}
                </h3>
                <p className="mt-2 text-[0.83rem] leading-relaxed text-muted-foreground">
                  {note.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
