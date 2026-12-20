import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLockup } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12 text-center">
      <BrandLockup />
      <p className="mt-12 text-xs font-bold uppercase tracking-[0.24em] text-primary">
        404
      </p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-foreground">
        This page isn&apos;t part of the network.
      </h1>
      <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
        The address may be mistyped, or the page may have moved. Head back to
        your workspace to continue.
      </p>
      <Button
        asChild
        className="mt-8 h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
      >
        <Link href="/dashboard">
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
      </Button>
    </div>
  );
}
