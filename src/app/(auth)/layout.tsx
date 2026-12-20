import type { ReactNode } from "react";
import { MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { BrandLockup } from "@/components/brand/logo";

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    text: "Role-based access that is enforced on the server, not just the screen.",
  },
  {
    icon: MapPin,
    text: "District and upazila kept current, so coordination starts in the right place.",
  },
  {
    icon: Sparkles,
    text: "All eight blood groups, with a profile that stays yours to maintain.",
  },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden overflow-hidden bg-crimson-deep text-cream lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
        {/* Restrained geometric depth: one dot lattice and two hairline rings. */}
        <div
          aria-hidden="true"
          className="bg-dot-lattice pointer-events-none absolute inset-0 opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -bottom-44 size-[32rem] rounded-full border border-cream/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-28 size-[22rem] rounded-full border border-cream/[0.07]"
        />

        <div className="relative">
          <BrandLockup tone="cream" />
        </div>

        <div className="relative max-w-md py-10">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-cream/55">
            A network that shows up
          </p>
          <h2 className="mt-5 font-display text-[2.75rem] leading-[1.06] font-medium tracking-tight xl:text-[3.15rem]">
            Every drop has a{" "}
            <em className="font-light italic text-[#F3C6C9]">name</em> behind it.
          </h2>
          <p className="mt-6 text-[0.975rem] leading-relaxed text-cream/75">
            Rokto brings donors, volunteers and coordinators into one calm,
            dependable workspace &mdash; organised by blood group, district and
            upazila.
          </p>
        </div>

        <ul className="relative space-y-4 border-t border-cream/15 pt-7">
          {HIGHLIGHTS.map((highlight) => {
            const Icon = highlight.icon;
            return (
              <li key={highlight.text} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-cream/10 text-[#F3C6C9]">
                  <Icon className="size-3.5" strokeWidth={2} />
                </span>
                <span className="text-[0.82rem] leading-relaxed text-cream/70">
                  {highlight.text}
                </span>
              </li>
            );
          })}
        </ul>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <div className="flex items-center px-5 pt-6 sm:px-8 lg:hidden">
          <BrandLockup />
        </div>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
          <div className="w-full max-w-[32rem]">{children}</div>
        </main>

        <footer className="px-5 pb-6 text-center text-xs text-muted-foreground sm:px-8 lg:text-left lg:px-12">
          © {new Date().getFullYear()} Rokto · Built for responsible donation
          coordination.
        </footer>
      </div>
    </div>
  );
}
