import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCog,
  ShieldCheck,
  ClipboardCheck,
  History,
  FileBarChart,
  Settings,
} from "lucide-react";

// perm: needs that permission | superOnly: Super Admin only
export const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Teachers", href: "/teachers", icon: UserCog, perm: "manage_teachers" },
  { label: "Admins", href: "/admins", icon: ShieldCheck, superOnly: true },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "History", href: "/history", icon: History },
  { label: "Reports", href: "/reports", icon: FileBarChart },
  { label: "Settings", href: "/settings", icon: Settings },
];