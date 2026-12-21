import {
  ClipboardList,
  Mail,
  House,
  Wallet,
  Droplets,
  FilePlus2,
  HeartHandshake,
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
 * Role-specific navigation. Authorization for every destination is always
 * re-checked on the server; hiding a link is only a usability aid.
 */
export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  donor: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "My Donation Requests",
      href: "/dashboard/my-donation-requests",
      icon: ClipboardList,
    },
    {
      label: "My Donations",
      href: "/dashboard/my-donations",
      icon: HeartHandshake,
    },
    {
      label: "Create Donation Request",
      href: "/dashboard/create-donation-request",
      icon: FilePlus2,
    },
    { label: "Profile", href: "/dashboard/profile", icon: UserRound },
  ],
  volunteer: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "All Blood Donation Requests",
      href: "/dashboard/all-blood-donation-request",
      icon: Droplets,
    },
    { label: "Profile", href: "/dashboard/profile", icon: UserRound },
  ],
  admin: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "All Users", href: "/dashboard/all-users", icon: UsersRound },
    { label: "Contact inbox", href: "/dashboard/contact-inbox", icon: Mail },
    {
      label: "All Blood Donation Requests",
      href: "/dashboard/all-blood-donation-request",
      icon: Droplets,
    },
    { label: "Profile", href: "/dashboard/profile", icon: UserRound },
  ],
};

export function getNavForRole(role: UserRole): NavItem[] {
  return [...NAV_BY_ROLE[role], { label: "Funding", href: "/funding", icon: Wallet }, { label: "Visit website", href: "/", icon: House }];
}
