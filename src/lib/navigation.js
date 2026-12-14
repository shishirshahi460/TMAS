import {
  LayoutDashboard,
  BarChart3,
  Users,
  BookOpen,
  CalendarClock,
  UserCog,
  ShieldCheck,
  ClipboardCheck,
  QrCode,
  Bell,
  Megaphone,
  History,
  FileBarChart,
  Settings,
} from "lucide-react";

// perm: needs that permission | superOnly: Super Admin only
export const navItems = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Dashboard", href: "/overview", icon: BarChart3 },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Students", href: "/students", icon: Users },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Routine", href: "/routine", icon: CalendarClock },
  { label: "Notices", href: "/notices", icon: Megaphone, perm: "manage_notices" },
  { label: "Teachers", href: "/teachers", icon: UserCog, perm: "manage_teachers" },
  { label: "Admins", href: "/admins", icon: ShieldCheck, superOnly: true },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "QR Attendance", href: "/qr", icon: QrCode },
  { label: "History", href: "/history", icon: History },
  { label: "Reports", href: "/reports", icon: FileBarChart },
  { label: "Settings", href: "/settings", icon: Settings },
];