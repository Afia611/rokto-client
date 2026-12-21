"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  HeartHandshake,
  Loader2,
  Pencil,
  Save,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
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
import {
  DistrictSelectField,
  UpazilaSelectField,
} from "@/components/geography-select-fields";
import { StatusPill } from "@/components/dashboard/status-pill";
import { apiFetch, getErrorMessage, type MeResponse } from "@/lib/api";
import {
  ROLE_LABELS,
  STATUS_LABELS,
  type BloodGroup,
} from "@/lib/blood";
import { getInitials } from "@/lib/format";
import {
  isValidDistrict,
  isValidUpazilaForDistrict,
} from "@/lib/geography";
import type { AppUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/lib/validation";

const INPUT_CLASSES =
  "h-11 rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";
const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";
const READ_ONLY_CLASSES =
  "h-11 rounded-lg border-input bg-muted/60 px-3.5 text-[0.9rem] text-muted-foreground shadow-none disabled:opacity-100";

interface SavedProfile {
  name: string;
  email: string;
  avatarUrl: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  availableForDonation: boolean;
  directoryConsent: boolean;
}

function readSavedProfile(
  user: Pick<
    AppUser,
    | "name"
    | "email"
    | "avatarUrl"
    | "bloodGroup"
    | "district"
    | "upazila"
    | "availableForDonation"
    | "directoryConsent"
  >,
): SavedProfile {
  return {
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl ?? "",
    bloodGroup: user.bloodGroup ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
    // Conservative defaults: only an explicit `true` opts in.
    availableForDonation: user.availableForDonation === true,
    directoryConsent: user.directoryConsent === true,
  };
}

function toDisplayValues(profile: SavedProfile): ProfileFormValues {
  return {
    name: profile.name,
    avatarUrl: profile.avatarUrl,
    bloodGroup: profile.bloodGroup,
    district: profile.district,
    upazila: profile.upazila,
    availableForDonation: profile.availableForDonation,
    directoryConsent: profile.directoryConsent,
  };
}

/**
 * Edit mode only offers values from the verified Bangladesh dataset. Older
 * free-text profile locations stay visible read-only until replaced.
 */
function toEditableValues(profile: SavedProfile): ProfileFormValues {
  const district = isValidDistrict(profile.district) ? profile.district : "";
  const upazila =
    district &&
    profile.upazila &&
    isValidUpazilaForDistrict(profile.upazila, district)
      ? profile.upazila
      : "";
  return {
    name: profile.name,
    avatarUrl: profile.avatarUrl,
    bloodGroup: profile.bloodGroup,
    district,
    upazila,
    availableForDonation: profile.availableForDonation,
    directoryConsent: profile.directoryConsent,
  };
}

export function ProfileForm({ user }: { user: AppUser }) {
  const router = useRouter();
  const isDonor = user.role === "donor";
  const [savedProfile, setSavedProfile] = useState<SavedProfile>(() =>
    readSavedProfile(user),
  );
  const [isEditing, setIsEditing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toDisplayValues(savedProfile),
    mode: "onTouched",
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const watchedAvatarUrl = useWatch({ control, name: "avatarUrl" }) ?? "";
  const watchedDistrict = useWatch({ control, name: "district" }) ?? "";
  const previewName = watchedName.trim() || savedProfile.name;
  const previewAvatar = watchedAvatarUrl.trim();
  const fieldsDisabled = !isEditing || isSubmitting;

  function startEditing() {
    setSubmitError(null);
    clearErrors();
    reset(toEditableValues(savedProfile));
    setIsEditing(true);
  }

  function cancelEditing() {
    if (isSubmitting) return;
    setSubmitError(null);
    clearErrors();
    reset(toDisplayValues(savedProfile));
    setIsEditing(false);
  }

  const onSubmit = handleSubmit(async (values) => {
    if (!isEditing) return;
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
          availableForDonation: values.availableForDonation === true,
          directoryConsent: values.directoryConsent === true,
        },
      });

      const nextSaved = readSavedProfile(updated);
      setSavedProfile(nextSaved);
      reset(toDisplayValues(nextSaved));
      setIsEditing(false);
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-[1.6rem] leading-snug font-medium text-foreground">
              Personal and donation details
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Your profile is read-only until you choose to edit it. District
              and upazila come from the verified Bangladesh address dataset, and
              the API validates every change again.
            </p>
          </div>
          {!isEditing ? (
            <Button
              type="button"
              variant="outline"
              onClick={startEditing}
              className="h-10 w-fit shrink-0 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent"
            >
              <Pencil className="size-3.5" />
              Edit profile
            </Button>
          ) : (
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-primary/[0.08] px-3 py-1 text-xs font-semibold text-primary">
              <Pencil className="size-3" aria-hidden="true" />
              Editing
            </span>
          )}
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

          <Field>
            <FieldLabel htmlFor="profile-email" className={LABEL_CLASSES}>
              Email address
            </FieldLabel>
            <Input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              readOnly
              aria-describedby="profile-email-help"
              className={READ_ONLY_CLASSES}
            />
            <FieldDescription id="profile-email-help" className="text-xs">
              Your sign-in email is managed by the server and can never be
              edited here.
            </FieldDescription>
          </Field>

          <Field data-invalid={Boolean(errors.name)}>
            <FieldLabel htmlFor="profile-name" className={LABEL_CLASSES}>
              Full name
            </FieldLabel>
            <Input
              id="profile-name"
              autoComplete="name"
              disabled={fieldsDisabled}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              className={cn(
                !isEditing ? READ_ONLY_CLASSES : INPUT_CLASSES,
              )}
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
              disabled={fieldsDisabled}
              aria-invalid={Boolean(errors.avatarUrl)}
              aria-describedby={
                errors.avatarUrl
                  ? "profile-avatar-url-error"
                  : "profile-avatar-url-help"
              }
              className={cn(
                !isEditing ? READ_ONLY_CLASSES : INPUT_CLASSES,
              )}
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
                  disabled={fieldsDisabled}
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
            <Controller
              control={control}
              name="district"
              render={({ field }) => (
                <DistrictSelectField
                  id="profile-district"
                  value={field.value ?? ""}
                  onChange={(nextDistrict) => {
                    field.onChange(nextDistrict);
                    const currentUpazila = getValues("upazila");
                    if (
                      currentUpazila &&
                      !isValidUpazilaForDistrict(
                        currentUpazila,
                        nextDistrict,
                      )
                    ) {
                      setValue("upazila", "", {
                        shouldDirty: true,
                        shouldValidate: false,
                      });
                    }
                  }}
                  onBlur={field.onBlur}
                  disabled={fieldsDisabled}
                  error={errors.district?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="upazila"
              render={({ field }) => (
                <UpazilaSelectField
                  id="profile-upazila"
                  value={field.value ?? ""}
                  district={watchedDistrict}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={fieldsDisabled}
                  error={errors.upazila?.message}
                />
              )}
            />
          </div>

          {isDonor ? (
            <section
              aria-labelledby="profile-availability-heading"
              className="space-y-3 rounded-xl border border-border/80 bg-muted/35 p-4 sm:p-5"
            >
              <div>
                <h3
                  id="profile-availability-heading"
                  className="font-display text-[1.1rem] leading-snug font-medium text-foreground"
                >
                  Donation availability
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  These are self-reported preferences, not a medical assessment.
                  Marking yourself available does not mean you are medically
                  eligible to donate &mdash; the hospital always performs its
                  own screening. Directory listing is a separate opt-in.
                </p>
              </div>

              <Controller
                control={control}
                name="availableForDonation"
                render={({ field }) => (
                  <ToggleRow
                    id="profile-available"
                    icon={HeartHandshake}
                    label="Available for donation"
                    stateLabel={field.value ? "Available" : "Unavailable"}
                    description="Let others know you are currently open to donation requests. Switch this off whenever you are unable to donate."
                    checked={field.value === true}
                    disabled={fieldsDisabled}
                    onChange={(next) => field.onChange(next)}
                  />
                )}
              />

              <Controller
                control={control}
                name="directoryConsent"
                render={({ field }) => (
                  <ToggleRow
                    id="profile-directory-consent"
                    icon={UsersRound}
                    label="List me in the available donor directory"
                    stateLabel={field.value ? "Listed" : "Not listed"}
                    description="Allow public donor searches to show your name, photo, blood group, location and self-reported availability. Visitors can save results as a PDF without photos or contact details. Turn this off to remove your listing from future searches."
                    checked={field.value === true}
                    disabled={fieldsDisabled}
                    onChange={(next) => field.onChange(next)}
                  />
                )}
              />
            </section>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-border/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {!isEditing
                ? "Your saved profile is read-only. Choose Edit profile to make changes."
                : isDirty
                  ? "You have unsaved changes."
                  : "Change any field, then save to update your profile."}
            </p>
            {isEditing ? (
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelEditing}
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-lg border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-accent sm:w-auto"
                >
                  <X className="size-4" />
                  Cancel
                </Button>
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
            ) : null}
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

          {isDonor ? (
            <dl className="mt-3 space-y-2 rounded-xl bg-muted/60 px-3.5 py-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="font-semibold text-muted-foreground">
                  Availability
                </dt>
                <dd
                  className={cn(
                    "font-semibold",
                    savedProfile.availableForDonation
                      ? "text-success"
                      : "text-muted-foreground",
                  )}
                >
                  {savedProfile.availableForDonation
                    ? "Available"
                    : "Unavailable"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="font-semibold text-muted-foreground">
                  Directory listing
                </dt>
                <dd className="font-semibold text-foreground">
                  {savedProfile.directoryConsent ? "Listed" : "Not listed"}
                </dd>
              </div>
              <p className="border-t border-border/70 pt-2 text-[0.68rem] leading-relaxed text-muted-foreground">
                Self-reported &mdash; not a confirmation of medical eligibility.
              </p>
            </dl>
          ) : null}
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

function ToggleRow({
  id,
  icon: Icon,
  label,
  stateLabel,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  icon: typeof HeartHandshake;
  label: string;
  stateLabel: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl bg-card px-3.5 py-3 ring-1 ring-border/70">
      <div className="min-w-0">
        <p
          id={`${id}-label`}
          className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground"
        >
          <Icon
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
            strokeWidth={1.9}
          />
          <span>{label}</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.08em] uppercase",
              checked
                ? "bg-success-soft text-success"
                : "bg-muted text-muted-foreground",
            )}
          >
            {stateLabel}
          </span>
        </p>
        <p
          id={`${id}-help`}
          className="mt-1.5 text-xs leading-relaxed text-muted-foreground"
        >
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "mt-0.5 inline-flex h-7 w-[3.25rem] shrink-0 items-center rounded-full border p-0.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-65",
          checked ? "border-primary bg-primary" : "border-border bg-muted",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "block size-5 rounded-full bg-card shadow-sm transition-transform",
            checked ? "translate-x-[1.3rem]" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}
