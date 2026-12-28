import {
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  type LucideIcon,
  ScrollText,
  Users,
} from "lucide-react";

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const NAV_LINKS: NavLink[] = [
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/students", label: "Students", icon: GraduationCap, adminOnly: true },
  { href: "/teachers", label: "Teachers", icon: Users, adminOnly: true },
  { href: "/logs", label: "Logs", icon: ScrollText, adminOnly: true },
];

export function navLinks(isAdmin: boolean): NavLink[] {
  return NAV_LINKS.filter((link) => !link.adminOnly || isAdmin);
}
