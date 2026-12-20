import type { Metadata } from "next";
import Link from "next/link";
import { BrandLockup } from "@/components/brand/logo";
import { PublicRequestView } from "@/components/public/public-request-view";

export const metadata: Metadata = {
  title: "Shared donation request",
  description:
    "A privacy-minimal public summary of a pending blood donation request on Rokto: blood group, district/upazila and donation date only.",
};

/**
 * Public shareable view for a pending donation request. It never requires a
 * session and only renders the privacy-minimal projection returned by
 * `GET /api/public/donation-requests/:id`.
 */
export default async function PublicRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border/70 bg-card/70">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/"
            aria-label="Rokto home"
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <BrandLockup />
          </Link>
          <span className="text-right text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
            Public request summary
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-5 py-10 sm:px-8 sm:py-14">
        <div className="w-full max-w-2xl">
          <PublicRequestView id={id} />
        </div>
      </main>

      <footer className="px-5 pb-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Rokto · Public links never include patient
        names, contact details or medical messages.
      </footer>
    </div>
  );
}
