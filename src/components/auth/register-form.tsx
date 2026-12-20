"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import { authClient } from "@/lib/auth-client";
import { describeAuthError } from "@/lib/auth-errors";
import { registerSchema, type RegisterFormValues } from "@/lib/validation";
import { PasswordInput } from "./password-input";

const INPUT_CLASSES =
  "h-11 rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";
const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      avatarUrl: "",
      bloodGroup: undefined,
      district: "",
      upazila: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      // Only profile fields are sent. `role` and `status` are server-owned and
      // deliberately never included in the sign-up payload.
      const { error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        avatarUrl: values.avatarUrl,
        bloodGroup: values.bloodGroup,
        district: values.district,
        upazila: values.upazila,
      });

      if (error) {
        setFormError(describeAuthError(error, "sign-up"));
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setFormError(
        "Something went wrong while creating your account. Please try again.",
      );
    }
  });

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
        Join Rokto
      </p>
      <h1 className="mt-3 font-display text-[2.35rem] leading-[1.08] font-medium tracking-tight text-foreground sm:text-[2.6rem]">
        Create your donor account.
      </h1>
      <p className="mt-3.5 text-[0.95rem] leading-relaxed text-muted-foreground">
        It takes a couple of minutes. Every new account starts as an active
        donor, and you can refine your details later.
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        {formError ? (
          <Alert
            variant="destructive"
            className="rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3"
          >
            <AlertCircle />
            <AlertTitle className="text-sm">
              We couldn&apos;t create your account
            </AlertTitle>
            <AlertDescription className="mt-0.5 text-[0.83rem] text-foreground/75">
              {formError}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.name)}>
            <FieldLabel htmlFor="name" className={LABEL_CLASSES}>
              Full name
            </FieldLabel>
            <Input
              id="name"
              autoComplete="name"
              placeholder="e.g. Ayesha Rahman"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
              className={INPUT_CLASSES}
              {...register("name")}
            />
            <FieldError
              id="name-error"
              errors={errors.name ? [errors.name] : undefined}
            />
          </Field>

          <Field data-invalid={Boolean(errors.email)}>
            <FieldLabel htmlFor="reg-email" className={LABEL_CLASSES}>
              Email address
            </FieldLabel>
            <Input
              id="reg-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "reg-email-error" : undefined}
              className={INPUT_CLASSES}
              {...register("email")}
            />
            <FieldError
              id="reg-email-error"
              errors={errors.email ? [errors.email] : undefined}
            />
          </Field>
        </div>

        <Field data-invalid={Boolean(errors.avatarUrl)}>
          <FieldLabel htmlFor="avatarUrl" className={LABEL_CLASSES}>
            Avatar URL{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="avatarUrl"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://example.com/photo.jpg"
            aria-invalid={Boolean(errors.avatarUrl)}
            aria-describedby={
              errors.avatarUrl ? "avatar-url-error" : "avatar-url-help"
            }
            className={INPUT_CLASSES}
            {...register("avatarUrl")}
          />
          <FieldDescription id="avatar-url-help" className="text-xs">
            Paste a link to a profile photo for now. Direct image uploads will
            replace this field later.
          </FieldDescription>
          <FieldError
            id="avatar-url-error"
            errors={errors.avatarUrl ? [errors.avatarUrl] : undefined}
          />
        </Field>

        <Field data-invalid={Boolean(errors.bloodGroup)}>
          <FieldLabel
            id="register-blood-group-label"
            className={LABEL_CLASSES}
          >
            Blood group
          </FieldLabel>
          <Controller
            control={control}
            name="bloodGroup"
            render={({ field }) => (
              <BloodGroupPicker
                name={field.name}
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(errors.bloodGroup)}
                labelledBy="register-blood-group-label"
                describedBy={
                  errors.bloodGroup ? "blood-group-error" : undefined
                }
              />
            )}
          />
          <FieldError
            id="blood-group-error"
            errors={errors.bloodGroup ? [errors.bloodGroup] : undefined}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.district)}>
            <FieldLabel htmlFor="district" className={LABEL_CLASSES}>
              District
            </FieldLabel>
            <Input
              id="district"
              autoComplete="address-level1"
              placeholder="e.g. Dhaka"
              aria-invalid={Boolean(errors.district)}
              aria-describedby={
                errors.district ? "district-error" : undefined
              }
              className={INPUT_CLASSES}
              {...register("district")}
            />
            <FieldError
              id="district-error"
              errors={errors.district ? [errors.district] : undefined}
            />
          </Field>

          <Field data-invalid={Boolean(errors.upazila)}>
            <FieldLabel htmlFor="upazila" className={LABEL_CLASSES}>
              Upazila
            </FieldLabel>
            <Input
              id="upazila"
              autoComplete="address-level2"
              placeholder="e.g. Dhanmondi"
              aria-invalid={Boolean(errors.upazila)}
              aria-describedby={errors.upazila ? "upazila-error" : undefined}
              className={INPUT_CLASSES}
              {...register("upazila")}
            />
            <FieldError
              id="upazila-error"
              errors={errors.upazila ? [errors.upazila] : undefined}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="reg-password" className={LABEL_CLASSES}>
              Password
            </FieldLabel>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              placeholder="Create a password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "reg-password-error" : "reg-password-help"
              }
              className={INPUT_CLASSES}
              {...register("password")}
            />
            <FieldDescription id="reg-password-help" className="text-xs">
              At least 8 characters, including a letter and a number.
            </FieldDescription>
            <FieldError
              id="reg-password-error"
              errors={errors.password ? [errors.password] : undefined}
            />
          </Field>

          <Field data-invalid={Boolean(errors.confirmPassword)}>
            <FieldLabel htmlFor="confirmPassword" className={LABEL_CLASSES}>
              Confirm password
            </FieldLabel>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "confirm-password-error" : undefined
              }
              className={INPUT_CLASSES}
              {...register("confirmPassword")}
            />
            <FieldError
              id="confirm-password-error"
              errors={
                errors.confirmPassword ? [errors.confirmPassword] : undefined
              }
            />
          </Field>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 h-12 w-full rounded-lg bg-primary text-[0.95rem] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] transition-colors hover:bg-crimson-deep"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating your account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <div className="rule-crimson mt-8 w-full" />

      <p className="mt-6 text-sm text-muted-foreground">
        Already registered?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline-offset-4 transition-colors hover:text-crimson-deep hover:underline"
        >
          Sign in instead
        </Link>
      </p>
    </div>
  );
}
