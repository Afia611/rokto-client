"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  ShieldBan,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSignOut } from "@/hooks/use-sign-out";
import { authClient } from "@/lib/auth-client";
import { describeAuthError } from "@/lib/auth-errors";
import { loginSchema, type LoginFormValues } from "@/lib/validation";
import { PasswordInput } from "./password-input";

const INPUT_CLASSES =
  "h-11 rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";
const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";

export function LoginForm({
  showBlockedNotice,
  blockedSession,
  next = "/dashboard",
}: {
  showBlockedNotice: boolean;
  blockedSession: boolean;
  next?: string;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const { signOut, isPending: isSigningOut } = useSignOut();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setFormError(describeAuthError(error, "sign-in"));
        return;
      }

      router.replace(next);
      router.refresh();
    } catch {
      setFormError(
        "Something went wrong while signing you in. Please try again.",
      );
    }
  });

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
        Welcome back
      </p>
      <h1 className="mt-3 font-display text-[2.35rem] leading-[1.08] font-medium tracking-tight text-foreground sm:text-[2.6rem]">
        Sign in to your workspace.
      </h1>
      <p className="mt-3.5 text-[0.95rem] leading-relaxed text-muted-foreground">
        Use the email and password you registered with. Your session is kept in
        a secure, same-site cookie.
      </p>

      {showBlockedNotice ? (
        <Alert
          variant="destructive"
          className="mt-6 rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3.5"
        >
          <ShieldBan />
          <AlertTitle>
            {blockedSession ? "This account is blocked" : "That account is blocked"}
          </AlertTitle>
          <AlertDescription className="text-foreground/75">
            {blockedSession
              ? "An administrator has blocked this account, so its session is no longer valid. Sign out below, or contact an administrator if you think this is a mistake."
              : "Blocked accounts cannot sign in. Contact an administrator if you believe this is a mistake."}
            {blockedSession ? (
              <span className="mt-3 block">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void signOut()}
                  disabled={isSigningOut}
                  className="h-8 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
                >
                  {isSigningOut ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                  {isSigningOut ? "Signing out…" : "Sign out of this session"}
                </Button>
              </span>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        {formError ? (
          <Alert
            variant="destructive"
            className="rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3"
          >
            <AlertCircle />
            <AlertTitle className="text-sm">We couldn&apos;t sign you in</AlertTitle>
            <AlertDescription className="mt-0.5 text-[0.83rem] text-foreground/75">
              {formError}
            </AlertDescription>
          </Alert>
        ) : null}

        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email" className={LABEL_CLASSES}>
            Email address
          </FieldLabel>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={INPUT_CLASSES}
            {...register("email")}
          />
          <FieldError
            id="email-error"
            errors={errors.email ? [errors.email] : undefined}
          />
        </Field>

        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="password" className={LABEL_CLASSES}>
            Password
          </FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={INPUT_CLASSES}
            {...register("password")}
          />
          <FieldError
            id="password-error"
            errors={errors.password ? [errors.password] : undefined}
          />
        </Field>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 h-12 w-full rounded-lg bg-primary text-[0.95rem] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] transition-colors hover:bg-crimson-deep"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <div className="rule-crimson mt-8 w-full" />

      <p className="mt-6 text-sm text-muted-foreground">
        New to Rokto?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline-offset-4 transition-colors hover:text-crimson-deep hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
