import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCog,
  ClipboardCheck,
  History,
  FileBarChart,
  Settings,
} from "lucide-react";

export const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Teachers", href: "/teachers", icon: UserCog, adminOnly: true },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "History", href: "/history", icon: History },
  { label: "Reports", href: "/reports", icon: FileBarChart },
  { label: "Settings", href: "/settings", icon: Settings },
];