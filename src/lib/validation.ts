import { z } from "zod";
import { BLOOD_GROUPS, isBloodGroup } from "./blood";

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

const localitySchema = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters.`)
    .max(64, `${label} must be 64 characters or fewer.`);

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
    district: localitySchema("District"),
    upazila: localitySchema("Upazila"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type RegisterFormValues = z.input<typeof registerSchema>;

/** Editable profile fields only; email, role and status are read-only here. */
export const profileFormSchema = z.object({
  name: nameSchema,
  avatarUrl: optionalHttpUrlSchema,
  bloodGroup: z
    .string()
    .refine(isBloodGroup, "Select your blood group."),
  district: localitySchema("District"),
  upazila: localitySchema("Upazila"),
});

export type ProfileFormValues = z.input<typeof profileFormSchema>;
