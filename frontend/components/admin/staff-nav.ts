import {
  ChartColumn, CircleUser, Image as ImageIcon, Inbox, LayoutDashboard, type LucideIcon, Mail, PanelsTopLeft, ScrollText, UserCog, UsersRound,
} from "lucide-react";
import type { StaffUser } from "@/lib/admin-api";

export const STAFF_HOME = "/admin/overview";
export type StaffPage = { href: string; label: string; icon: LucideIcon; /** null: everyone who can sign in. */ permission: string | null; count?: "enquiries" | "applications" };
type Group = { heading: string | null; items: StaffPage[] };

const GROUPS: Group[] = [
  { heading: null, items: [{ href: STAFF_HOME, label: "Overview", icon: LayoutDashboard, permission: null }] },
  { heading: "Inbox", items: [
    { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, permission: "enquiries.read", count: "enquiries" },
    { href: "/admin/recruitment", label: "Recruitment", icon: UsersRound, permission: "recruitment.read", count: "applications" },
  ] },
  { heading: "Website", items: [
    { href: "/admin/content", label: "Content", icon: PanelsTopLeft, permission: "content.edit" },
    { href: "/admin/media", label: "Media", icon: ImageIcon, permission: "content.edit" },
    { href: "/admin/analytics", label: "Analytics", icon: ChartColumn, permission: "analytics.read" },
  ] },
  { heading: "Administration", items: [
    { href: "/admin/users", label: "Users", icon: UserCog, permission: "users.manage" },
    { href: "/admin/email", label: "Email", icon: Mail, permission: "users.manage" },
    { href: "/admin/audit", label: "Audit log", icon: ScrollText, permission: "audit.read" },
    { href: "/admin/account", label: "My account", icon: CircleUser, permission: null },
  ] },
];

/** The menu a person may see. Until required two-factor sign-in is set up, only My account (D-010). */
export function staffMenu(user: StaffUser): Group[] {
  const allowed = (item: StaffPage) =>
    user.two_factor_enrollment_required ? item.href === "/admin/account" : item.permission === null || user.permissions.includes(item.permission);
  return GROUPS.map((group) => ({ ...group, items: group.items.filter(allowed) })).filter((group) => group.items.length > 0);
}
