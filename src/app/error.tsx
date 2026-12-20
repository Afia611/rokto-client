"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" strokeWidth={1.8} />
        </div>
        <h1 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          We couldn&apos;t load this page. This can happen if the database is
          briefly unreachable or the server is not configured yet. Try again in
          a moment.
        </p>
        <Button
          type="button"
          onClick={reset}
          className="mt-6 h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
        >
          <RotateCcw className="size-4" />
          Try again
        </Button>
      </div>
    </div>
  );
}
