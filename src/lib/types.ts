import type { AccountStatus, BloodGroup, UserRole } from "./blood";

/**
 * Normalized, serializable user shared between server components and client
 * components. Role and status always come from the current database record.
 */
export interface AppUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  bloodGroup: BloodGroup | null;
  district: string | null;
  upazila: string | null;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  createdAt: string | null;
}
