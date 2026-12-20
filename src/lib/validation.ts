import { z } from "zod";
import { BLOOD_GROUPS, isBloodGroup } from "./blood";
import {
  isValidDistrict,
  isValidUpazilaForDistrict,
} from "./geography";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name must be 80 characters or fewer.");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address."))
  .transform((value) => value.toLowerCase());

const optionalHttpUrlSchema = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(2048, "URL is too long.")
    .refine(isHttpUrl, "Enter a valid http:// or https:// URL."),
]);

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Password must be 128 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export type LoginFormValues = z.input<typeof loginSchema>;

/**
 * Registration form values. `role` and `status` are intentionally absent:
 * they are owned by the server and never accepted from the client.
 */
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    avatarUrl: optionalHttpUrlSchema,
    bloodGroup: z.enum(BLOOD_GROUPS, { error: "Select your blood group." }),
    district: z.string().trim().refine(isValidDistrict, "Select a valid Bangladesh district."),
    upazila: z.string().trim().min(1, "Select an upazila."),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => isValidUpazilaForDistrict(values.upazila, values.district), {
    path: ["upazila"],
    message: "Select an upazila in the chosen district.",
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type RegisterFormValues = z.input<typeof registerSchema>;

/**
 * Editable profile fields only; email, role and status are read-only here.
 * District and upazila use the verified Bangladesh dataset shared with the
 * selectors and the API's donation request validation.
 */
export const profileFormSchema = z
  .object({
    name: nameSchema,
    avatarUrl: optionalHttpUrlSchema,
    bloodGroup: z
      .string()
      .refine(isBloodGroup, "Select your blood group."),
    district: z
      .string()
      .trim()
      .refine(isValidDistrict, "Select a valid Bangladesh district."),
    upazila: z.string().trim().min(1, "Select an upazila."),
    availableForDonation: z.boolean(),
    directoryConsent: z.boolean(),
  })
  .superRefine((values, context) => {
    if (
      isValidDistrict(values.district) &&
      values.upazila &&
      !isValidUpazilaForDistrict(values.upazila, values.district)
    ) {
      context.addIssue({
        code: "custom",
        path: ["upazila"],
        message: "Select a valid upazila in the chosen district.",
      });
    }
  });

export type ProfileFormValues = z.input<typeof profileFormSchema>;

function isCalendarDateInput(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2999) return false;
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/**
 * Create/edit payload for a blood donation request. Requester identity,
 * status and donor fields are intentionally absent: the API derives or
 * assigns them server-side.
 */
export const donationRequestFormSchema = z
  .object({
    recipientName: z
      .string()
      .trim()
      .min(2, "Recipient name must be at least 2 characters.")
      .max(80, "Recipient name must be 80 characters or fewer."),
    recipientDistrict: z
      .string()
      .trim()
      .min(1, "Select a recipient district.")
      .refine(isValidDistrict, "Select a valid Bangladesh district."),
    recipientUpazila: z
      .string()
      .trim()
      .min(1, "Select a recipient upazila."),
    hospitalName: z
      .string()
      .trim()
      .min(2, "Hospital name must be at least 2 characters.")
      .max(120, "Hospital name must be 120 characters or fewer."),
    fullAddress: z
      .string()
      .trim()
      .min(5, "Full address must be at least 5 characters.")
      .max(250, "Full address must be 250 characters or fewer."),
    bloodGroup: z
      .string()
      .refine(isBloodGroup, "Select the required blood group."),
    donationDate: z
      .string()
      .trim()
      .min(1, "Choose a donation date.")
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid donation date.")
      .refine(isCalendarDateInput, "Choose a valid donation date."),
    donationTime: z
      .string()
      .trim()
      .min(1, "Choose a donation time.")
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid 24-hour time."),
    requestMessage: z
      .string()
      .trim()
      .min(5, "Request message must be at least 5 characters.")
      .max(500, "Request message must be 500 characters or fewer."),
  })
  .superRefine((values, context) => {
    if (
      values.recipientDistrict &&
      values.recipientUpazila &&
      isValidDistrict(values.recipientDistrict) &&
      !isValidUpazilaForDistrict(
        values.recipientUpazila,
        values.recipientDistrict,
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["recipientUpazila"],
        message: "Select a valid upazila in the chosen district.",
      });
    }
  });

export type DonationRequestFormValues = z.input<
  typeof donationRequestFormSchema
>;
