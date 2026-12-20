"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Loader2, Save, Send } from "lucide-react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import {
  DistrictSelectField,
  UpazilaSelectField,
} from "@/components/geography-select-fields";
import {
  apiFetch,
  getErrorMessage,
  type DonationRequestRecord,
  type DonationRequestResponse,
} from "@/lib/api";
import type { BloodGroup } from "@/lib/blood";
import { isValidUpazilaForDistrict } from "@/lib/geography";
import {
  donationRequestFormSchema,
  type DonationRequestFormValues,
} from "@/lib/validation";

const INPUT_CLASSES =
  "h-11 rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";
const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";
const READ_ONLY_CLASSES =
  "h-11 rounded-lg border-input bg-muted/60 px-3.5 text-[0.9rem] text-muted-foreground shadow-none disabled:opacity-100";
const TEXTAREA_CLASSES =
  "min-h-32 resize-y rounded-lg border-input bg-card px-3.5 py-3 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/65";

function toFormValues(
  request: DonationRequestRecord | undefined,
): DonationRequestFormValues {
  if (request) {
    return {
      recipientName: request.recipientName,
      recipientDistrict: request.recipientDistrict,
      recipientUpazila: request.recipientUpazila,
      hospitalName: request.hospitalName,
      fullAddress: request.fullAddress,
      bloodGroup: request.bloodGroup,
      donationDate: request.donationDate,
      donationTime: request.donationTime,
      requestMessage: request.requestMessage,
    };
  }
  return {
    recipientName: "",
    recipientDistrict: "",
    recipientUpazila: "",
    hospitalName: "",
    fullAddress: "",
    bloodGroup: "",
    donationDate: "",
    donationTime: "",
    requestMessage: "",
  };
}

export interface DonationRequestFormProps {
  mode: "create" | "edit";
  requester: { name: string; email: string };
  requestId?: string;
  initialRequest?: DonationRequestRecord;
}

export function DonationRequestForm({
  mode,
  requester,
  requestId,
  initialRequest,
}: DonationRequestFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<DonationRequestFormValues>({
    resolver: zodResolver(donationRequestFormSchema),
    defaultValues: toFormValues(initialRequest),
    mode: "onTouched",
  });

  const watchedDistrict =
    useWatch({ control, name: "recipientDistrict" }) ?? "";
  const watchedMessage = useWatch({ control, name: "requestMessage" }) ?? "";

  const cancelHref =
    mode === "create"
      ? "/dashboard/my-donation-requests"
      : `/dashboard/donation-request/${encodeURIComponent(requestId ?? "")}`;

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    const payload = {
      recipientName: values.recipientName,
      recipientDistrict: values.recipientDistrict,
      recipientUpazila: values.recipientUpazila,
      hospitalName: values.hospitalName,
      fullAddress: values.fullAddress,
      bloodGroup: values.bloodGroup as BloodGroup,
      donationDate: values.donationDate,
      donationTime: values.donationTime,
      requestMessage: values.requestMessage,
    };

    try {
      if (mode === "create") {
        await apiFetch<DonationRequestResponse>("/api/donation-requests", {
          method: "POST",
          body: payload,
        });
        toast.success("Donation request submitted", {
          description:
            "Your request is pending and ready for a donor to accept.",
        });
        router.push("/dashboard/my-donation-requests");
        router.refresh();
        return;
      }

      if (!requestId) {
        setSubmitError("This donation request could not be identified.");
        return;
      }

      await apiFetch<DonationRequestResponse>(
        `/api/donation-requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          body: payload,
        },
      );
      toast.success("Donation request updated", {
        description: "The latest details have been saved.",
      });
      router.push(
        `/dashboard/donation-request/${encodeURIComponent(requestId)}`,
      );
      router.refresh();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-[1.6rem] leading-snug font-medium text-foreground">
          {mode === "create"
            ? "Recipient and donation details"
            : "Edit request details"}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {mode === "create"
            ? "Tell donors who needs blood, where and when. Your request starts as pending until a donor accepts it."
            : "Update the general request details. Status changes and donor assignment happen only through the lifecycle actions."}
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-7">
        {submitError ? (
          <Alert
            variant="destructive"
            className="rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3"
          >
            <AlertCircle />
            <AlertTitle className="text-sm">
              We couldn&apos;t save this donation request
            </AlertTitle>
            <AlertDescription className="mt-0.5 text-[0.83rem] text-foreground/75">
              {submitError}
            </AlertDescription>
          </Alert>
        ) : null}

        <section className="space-y-5">
          <div>
            <h3 className="font-display text-[1.2rem] font-medium text-foreground">
              Requester
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {mode === "create"
                ? "Taken from your verified account and never edited from this form."
                : "Locked to the original requester so ownership can never be reassigned."}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel
                htmlFor="request-requester-name"
                className={LABEL_CLASSES}
              >
                Requester name
              </FieldLabel>
              <Input
                id="request-requester-name"
                value={requester.name}
                disabled
                readOnly
                className={READ_ONLY_CLASSES}
              />
            </Field>

            <Field>
              <FieldLabel
                htmlFor="request-requester-email"
                className={LABEL_CLASSES}
              >
                Requester email
              </FieldLabel>
              <Input
                id="request-requester-email"
                type="email"
                value={requester.email}
                disabled
                readOnly
                className={READ_ONLY_CLASSES}
              />
            </Field>
          </div>
        </section>

        <div className="h-px bg-border/80" />

        <section className="space-y-5">
          <h3 className="font-display text-[1.2rem] font-medium text-foreground">
            Recipient &amp; location
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.recipientName)}>
              <FieldLabel
                htmlFor="request-recipient-name"
                className={LABEL_CLASSES}
              >
                Recipient name
              </FieldLabel>
              <Input
                id="request-recipient-name"
                autoComplete="off"
                placeholder="e.g. Rahima Begum"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.recipientName)}
                aria-describedby={
                  errors.recipientName
                    ? "request-recipient-name-error"
                    : undefined
                }
                className={INPUT_CLASSES}
                {...register("recipientName")}
              />
              <FieldDescription className="text-xs">The recipient name appears in the public pending-request list. Use a name shared with permission.</FieldDescription>
              <FieldError
                id="request-recipient-name-error"
                errors={
                  errors.recipientName ? [errors.recipientName] : undefined
                }
              />
            </Field>

            <Field data-invalid={Boolean(errors.hospitalName)}>
              <FieldLabel
                htmlFor="request-hospital-name"
                className={LABEL_CLASSES}
              >
                Hospital name
              </FieldLabel>
              <Input
                id="request-hospital-name"
                autoComplete="off"
                placeholder="e.g. Savar Upazila Health Complex"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.hospitalName)}
                aria-describedby={
                  errors.hospitalName
                    ? "request-hospital-name-error"
                    : undefined
                }
                className={INPUT_CLASSES}
                {...register("hospitalName")}
              />
              <FieldError
                id="request-hospital-name-error"
                errors={errors.hospitalName ? [errors.hospitalName] : undefined}
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Controller
              control={control}
              name="recipientDistrict"
              render={({ field }) => (
                <DistrictSelectField
                  id="request-recipient-district"
                  value={field.value ?? ""}
                  onChange={(nextDistrict) => {
                    field.onChange(nextDistrict);
                    const currentUpazila = getValues("recipientUpazila");
                    if (
                      currentUpazila &&
                      !isValidUpazilaForDistrict(
                        currentUpazila,
                        nextDistrict,
                      )
                    ) {
                      setValue("recipientUpazila", "", {
                        shouldDirty: true,
                        shouldValidate: false,
                      });
                    }
                  }}
                  onBlur={field.onBlur}
                  disabled={isSubmitting}
                  error={errors.recipientDistrict?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="recipientUpazila"
              render={({ field }) => (
                <UpazilaSelectField
                  id="request-recipient-upazila"
                  value={field.value ?? ""}
                  district={watchedDistrict}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={isSubmitting}
                  error={errors.recipientUpazila?.message}
                />
              )}
            />
          </div>

          <Field data-invalid={Boolean(errors.fullAddress)}>
            <FieldLabel
              htmlFor="request-full-address"
              className={LABEL_CLASSES}
            >
              Full address
            </FieldLabel>
            <Input
              id="request-full-address"
              autoComplete="off"
              placeholder="House, road, area, hospital ward or cabin"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.fullAddress)}
              aria-describedby={
                errors.fullAddress
                  ? "request-full-address-error"
                  : "request-full-address-help"
              }
              className={INPUT_CLASSES}
              {...register("fullAddress")}
            />
            <FieldDescription
              id="request-full-address-help"
              className="text-xs"
            >
              Add the landmarks or ward details a donor needs to find the
              recipient.
            </FieldDescription>
            <FieldError
              id="request-full-address-error"
              errors={errors.fullAddress ? [errors.fullAddress] : undefined}
            />
          </Field>
        </section>

        <div className="h-px bg-border/80" />

        <section className="space-y-5">
          <h3 className="font-display text-[1.2rem] font-medium text-foreground">
            Donation need
          </h3>

          <Field data-invalid={Boolean(errors.bloodGroup)}>
            <FieldLabel
              id="request-blood-group-label"
              className={LABEL_CLASSES}
            >
              Required blood group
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
                  labelledBy="request-blood-group-label"
                  describedBy={
                    errors.bloodGroup
                      ? "request-blood-group-error"
                      : undefined
                  }
                />
              )}
            />
            <FieldError
              id="request-blood-group-error"
              errors={errors.bloodGroup ? [errors.bloodGroup] : undefined}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.donationDate)}>
              <FieldLabel htmlFor="request-date" className={LABEL_CLASSES}>
                Donation date
              </FieldLabel>
              <Input
                id="request-date"
                type="date"
                autoComplete="off"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.donationDate)}
                aria-describedby={
                  errors.donationDate
                    ? "request-date-error"
                    : "request-date-help"
                }
                className={INPUT_CLASSES}
                {...register("donationDate")}
              />
              <FieldDescription id="request-date-help" className="text-xs">
                Bangladesh local calendar date.
              </FieldDescription>
              <FieldError
                id="request-date-error"
                errors={errors.donationDate ? [errors.donationDate] : undefined}
              />
            </Field>

            <Field data-invalid={Boolean(errors.donationTime)}>
              <FieldLabel htmlFor="request-time" className={LABEL_CLASSES}>
                Donation time
              </FieldLabel>
              <Input
                id="request-time"
                type="time"
                step={60}
                autoComplete="off"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.donationTime)}
                aria-describedby={
                  errors.donationTime
                    ? "request-time-error"
                    : "request-time-help"
                }
                className={INPUT_CLASSES}
                {...register("donationTime")}
              />
              <FieldDescription id="request-time-help" className="text-xs">
                Bangladesh local time (24-hour).
              </FieldDescription>
              <FieldError
                id="request-time-error"
                errors={errors.donationTime ? [errors.donationTime] : undefined}
              />
            </Field>
          </div>

          <Field data-invalid={Boolean(errors.requestMessage)}>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel
                htmlFor="request-message"
                className={LABEL_CLASSES}
              >
                Request message
              </FieldLabel>
              <span className="text-xs text-muted-foreground">
                {watchedMessage.length}/500
              </span>
            </div>
            <Textarea
              id="request-message"
              rows={5}
              maxLength={500}
              placeholder="Describe the request without including private medical records or unnecessary personal information."
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.requestMessage)}
              aria-describedby={
                errors.requestMessage ? "request-message-error" : undefined
              }
              className={TEXTAREA_CLASSES}
              {...register("requestMessage")}
            />
            <FieldError
              id="request-message-error"
              errors={errors.requestMessage ? [errors.requestMessage] : undefined}
            />
          </Field>
        </section>

        <div className="flex flex-col gap-3 border-t border-border/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {mode === "create"
              ? "New requests always start as pending. A donor accepts the request explicitly before donating."
              : "Status and donor details are managed separately from these request fields."}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => router.push(cancelHref)}
              className="h-11 w-full rounded-lg border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-accent sm:w-auto"
            >
              <ArrowLeft className="size-4" />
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
                  {mode === "create" ? "Submitting…" : "Updating…"}
                </>
              ) : mode === "create" ? (
                <>
                  <Send className="size-4" />
                  Request submit
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Update Donation Request
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
