import {
  ClipboardList,
  LayoutDashboard,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "./blood";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Role-specific navigation. Donors keep a focused account menu, volunteers
 * get a shortcut to their on-ground notes, and admins additionally unlock
 * user management. Authorization is always re-checked on the server.
 */
export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  donor: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My profile", href: "/dashboard/profile", icon: UserRound },
  ],
  volunteer: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "Volunteer notes",
      href: "/dashboard#volunteer-notes",
      icon: ClipboardList,
    },
    { label: "My profile", href: "/dashboard/profile", icon: UserRound },
  ],
  admin: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Users", href: "/dashboard/users", icon: UsersRound },
    { label: "My profile", href: "/dashboard/profile", icon: UserRound },
  ],
};

export function getNavForRole(role: UserRole): NavItem[] {
  return NAV_BY_ROLE[role];
}
