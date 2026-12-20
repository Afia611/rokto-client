"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import { StatusPill } from "@/components/dashboard/status-pill";
import { apiFetch, getErrorMessage, type MeResponse } from "@/lib/api";
import { ROLE_LABELS, STATUS_LABELS, type BloodGroup } from "@/lib/blood";
import { getInitials } from "@/lib/format";
import type { AppUser } from "@/lib/types";
import { profileFormSchema, type ProfileFormValues } from "@/lib/validation";

const INPUT_CLASSES =
  "h-11 rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";
const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";
const READ_ONLY_CLASSES =
  "h-11 rounded-lg border-input bg-muted/60 px-3.5 text-[0.9rem] text-muted-foreground disabled:opacity-100";

export function ProfileForm({ user }: { user: AppUser }) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user.name,
      avatarUrl: user.avatarUrl ?? "",
      bloodGroup: user.bloodGroup ?? "",
      district: user.district ?? "",
      upazila: user.upazila ?? "",
    },
    mode: "onTouched",
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const watchedAvatarUrl = useWatch({ control, name: "avatarUrl" }) ?? "";
  const previewName = watchedName.trim() || user.name;
  const previewAvatar = watchedAvatarUrl.trim();

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const { user: updated } = await apiFetch<MeResponse>("/api/me", {
        method: "PATCH",
        body: {
          name: values.name,
          avatarUrl: values.avatarUrl,
          bloodGroup: values.bloodGroup as BloodGroup,
          district: values.district,
          upazila: values.upazila,
        },
      });

      reset({
        name: updated.name,
        avatarUrl: updated.avatarUrl ?? "",
        bloodGroup: updated.bloodGroup ?? "",
        district: updated.district ?? "",
        upazila: updated.upazila ?? "",
      });
      toast.success("Profile updated.", {
        description: "Your changes are now live across the workspace.",
      });
      // Re-renders server components (layout + page) with fresh database data.
      router.refresh();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="max-w-xl">
          <h2 className="font-display text-[1.6rem] leading-snug font-medium text-foreground">
            Personal and donation details
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Update the details the network uses to recognise and reach you.
            Changes are checked again by the API before they are saved.
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
          {submitError ? (
            <Alert
              variant="destructive"
              className="rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3"
            >
              <AlertCircle />
              <AlertTitle className="text-sm">
                We couldn&apos;t save your profile
              </AlertTitle>
              <AlertDescription className="mt-0.5 text-[0.83rem] text-foreground/75">
                {submitError}
              </AlertDescription>
            </Alert>
          ) : null}

          <Field data-invalid={Boolean(errors.name)}>
            <FieldLabel htmlFor="profile-name" className={LABEL_CLASSES}>
              Full name
            </FieldLabel>
            <Input
              id="profile-name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              className={INPUT_CLASSES}
              {...register("name")}
            />
            <FieldError
              id="profile-name-error"
              errors={errors.name ? [errors.name] : undefined}
            />
          </Field>

          <Field data-invalid={Boolean(errors.avatarUrl)}>
            <FieldLabel htmlFor="profile-avatar-url" className={LABEL_CLASSES}>
              Avatar URL{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="profile-avatar-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://example.com/photo.jpg"
              aria-invalid={Boolean(errors.avatarUrl)}
              aria-describedby={
                errors.avatarUrl
                  ? "profile-avatar-url-error"
                  : "profile-avatar-url-help"
              }
              className={INPUT_CLASSES}
              {...register("avatarUrl")}
            />
            <FieldDescription id="profile-avatar-url-help" className="text-xs">
              Leave this empty to use your initials. Direct image uploads are
              planned for a later phase.
            </FieldDescription>
            <FieldError
              id="profile-avatar-url-error"
              errors={errors.avatarUrl ? [errors.avatarUrl] : undefined}
            />
          </Field>

          <Field data-invalid={Boolean(errors.bloodGroup)}>
            <FieldLabel
              id="profile-blood-group-label"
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
                  disabled={isSubmitting}
                  invalid={Boolean(errors.bloodGroup)}
                  labelledBy="profile-blood-group-label"
                  describedBy={
                    errors.bloodGroup ? "profile-blood-group-error" : undefined
                  }
                />
              )}
            />
            <FieldError
              id="profile-blood-group-error"
              errors={errors.bloodGroup ? [errors.bloodGroup] : undefined}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.district)}>
              <FieldLabel htmlFor="profile-district" className={LABEL_CLASSES}>
                District
              </FieldLabel>
              <Input
                id="profile-district"
                autoComplete="address-level1"
                placeholder="e.g. Dhaka"
                aria-invalid={Boolean(errors.district)}
                aria-describedby={
                  errors.district ? "profile-district-error" : undefined
                }
                className={INPUT_CLASSES}
                {...register("district")}
              />
              <FieldError
                id="profile-district-error"
                errors={errors.district ? [errors.district] : undefined}
              />
            </Field>

            <Field data-invalid={Boolean(errors.upazila)}>
              <FieldLabel htmlFor="profile-upazila" className={LABEL_CLASSES}>
                Upazila
              </FieldLabel>
              <Input
                id="profile-upazila"
                autoComplete="address-level2"
                placeholder="e.g. Dhanmondi"
                aria-invalid={Boolean(errors.upazila)}
                aria-describedby={
                  errors.upazila ? "profile-upazila-error" : undefined
                }
                className={INPUT_CLASSES}
                {...register("upazila")}
              />
              <FieldError
                id="profile-upazila-error"
                errors={errors.upazila ? [errors.upazila] : undefined}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isDirty
                ? "You have unsaved changes."
                : "Your saved profile is up to date."}
            </p>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] transition-colors hover:bg-crimson-deep sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Save changes
                </>
              )}
            </Button>
          </div>
        </form>
      </section>

      <aside className="flex flex-col gap-6">
        <section className="rounded-2xl border border-border bg-card p-6">
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
            Preview
          </p>
          <div className="mt-4 flex items-center gap-4">
            <Avatar className="size-16 ring-1 ring-border">
              {previewAvatar ? (
                <AvatarImage
                  src={previewAvatar}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <AvatarFallback className="bg-primary font-display text-xl font-semibold text-primary-foreground">
                {getInitials(previewName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-display text-xl leading-tight font-medium text-foreground">
                {previewName}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl bg-muted/60 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Account status
            </span>
            <StatusPill status={user.status} />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/[0.07] text-primary">
              <ShieldCheck aria-hidden="true" className="size-4" />
            </span>
            <h3 className="font-display text-[1.15rem] font-medium text-foreground">
              Managed by the server
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            These fields are read-only. Contact an administrator if your email
            or role needs to change.
          </p>

          <div className="mt-5 space-y-4">
            <Field>
              <FieldLabel
                htmlFor="profile-email"
                className="text-[0.78rem] font-semibold text-muted-foreground"
              >
                Email address
              </FieldLabel>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                disabled
                readOnly
                className={READ_ONLY_CLASSES}
              />
            </Field>
            <Field>
              <FieldLabel
                htmlFor="profile-role"
                className="text-[0.78rem] font-semibold text-muted-foreground"
              >
                Role
              </FieldLabel>
              <Input
                id="profile-role"
                value={ROLE_LABELS[user.role]}
                disabled
                readOnly
                className={READ_ONLY_CLASSES}
              />
            </Field>
            <Field>
              <FieldLabel
                htmlFor="profile-status"
                className="text-[0.78rem] font-semibold text-muted-foreground"
              >
                Account status
              </FieldLabel>
              <Input
                id="profile-status"
                value={STATUS_LABELS[user.status]}
                disabled
                readOnly
                className={READ_ONLY_CLASSES}
              />
            </Field>
          </div>
        </section>
      </aside>
    </div>
  );
}
