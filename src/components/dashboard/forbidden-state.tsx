import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ForbiddenState({
  title = "Administrator access required",
  description = "This area is limited to administrators. If you believe you need access, ask an existing administrator to review your role.",
  showBack = true,
}: {
  title?: string;
  description?: string;
  showBack?: boolean;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <ShieldAlert className="size-6" strokeWidth={1.8} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {showBack ? (
        <Button
          asChild
          variant="outline"
          className="mt-6 h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold"
        >
          <Link href="/dashboard">
            <ArrowLeft className="size-4" />
            Back to overview
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
