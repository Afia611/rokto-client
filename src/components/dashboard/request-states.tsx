"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  FileQuestion,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";

export function SessionExpiredState({
  description = "For your security, sign in again to continue working with donation requests.",
}: {
  description?: string;
}) {
  const { signOut, isPending } = useSignOut();

  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-warning-soft text-warning">
        <AlertCircle className="size-6" strokeWidth={1.8} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
        Your session has ended
      </h2>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <Button
        type="button"
        onClick={() => void signOut()}
        disabled={isPending}
        className="mt-6 h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
      >
        {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        {isPending ? "Redirecting…" : "Sign in again"}
      </Button>
    </div>
  );
}

export function DonationRequestNotFoundState({
  backHref = "/dashboard",
  backLabel = "Back to dashboard",
}: {
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <FileQuestion className="size-6" strokeWidth={1.8} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
        Donation request not found
      </h2>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        This request may have been deleted, or the link is incorrect. Head back
        to your workspace to see the requests you can access.
      </p>
      <Button
        asChild
        variant="outline"
        className="mt-6 h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold"
      >
        <Link href={backHref}>
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>
      </Button>
    </div>
  );
}

export function DonationRequestLoadErrorState({
  message,
  onRetry,
  backHref = "/dashboard",
}: {
  message: string;
  onRetry?: () => void;
  backHref?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" strokeWidth={1.8} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
        We couldn&apos;t load this donation request
      </h2>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button
            type="button"
            onClick={onRetry}
            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
          >
            Try again
          </Button>
        ) : null}
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold"
        >
          <Link href={backHref}>
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
