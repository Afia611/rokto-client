"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import { DistrictSelectField, UpazilaSelectField } from "@/components/geography-select-fields";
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
  const [directoryConsent, setDirectoryConsent] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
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

  const district = useWatch({ control, name: "district" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      let avatarUrl = values.avatarUrl;
      if (avatarFile && !avatarUrl) {
        const image = new FormData();
        image.append("image", avatarFile);
        const response = await fetch("/api/avatar", { method: "POST", body: image });
        const result = await response.json() as { url?: string; error?: string };
        if (!response.ok || !result.url) {
          setFormError(result.error ?? "Photo upload failed. Please try again.");
          return;
        }
        avatarUrl = result.url;
        setValue("avatarUrl", avatarUrl);
      }
      // Only profile fields are sent. `role` and `status` are server-owned and
      // deliberately never included in the sign-up payload.
      const { error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        avatarUrl,
        bloodGroup: values.bloodGroup,
        district: values.district,
        upazila: values.upazila,
        directoryConsent,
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

        <Field>
          <FieldLabel htmlFor="avatar-file" className={LABEL_CLASSES}>
            Profile photo <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="avatar-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isSubmitting}
            className={INPUT_CLASSES}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setValue("avatarUrl", "");
              if (file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024)) {
                event.target.value = "";
                setAvatarFile(null);
                setFormError("Choose a JPEG, PNG or WebP image under 2 MB.");
                return;
              }
              setAvatarFile(file);
              setFormError(null);
            }}
          />
          <FieldDescription className="text-xs">
            JPEG, PNG or WebP, up to 2 MB. Your photo is hosted by ImgBB and may be visible to other users. Use a photo you are comfortable sharing.
          </FieldDescription>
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
          <Controller
            control={control}
            name="district"
            render={({ field }) => (
              <DistrictSelectField
                id="register-district"
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  setValue("upazila", "", { shouldDirty: true });
                }}
                onBlur={field.onBlur}
                disabled={isSubmitting}
                error={errors.district?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="upazila"
            render={({ field }) => (
              <UpazilaSelectField
                id="register-upazila"
                district={district}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={isSubmitting}
                error={errors.upazila?.message}
              />
            )}
          />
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

        <label className="flex gap-2 items-start text-sm">
          <input type="checkbox" className="mt-1 accent-primary" checked={directoryConsent} onChange={event => setDirectoryConsent(event.target.checked)} />
          <span>Show my name, photo, blood group, location and availability in the public donor directory. Visitors can save results as a PDF (without photos or contact details). Change this in your profile.</span>
        </label>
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
