"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, User } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Logo from "@/components/student/Logo";
import { sidebarNav, topNav } from "@/lib/student-navigation";
import { cn } from "@/lib/utils";

export default function StudentShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [student, setStudent] = useState(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    fetch("/api/student/me")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setStudent(res.student);
        else router.replace("/student/login");
      })
      .catch(() => {});

    // Profile page announces changes so the header updates without a refresh
    const onUpdate = (e) => setStudent((s) => (s ? { ...s, ...e.detail } : s));
    window.addEventListener("tmas:student-updated", onUpdate);
    return () => window.removeEventListener("tmas:student-updated", onUpdate);
  }, [router]);

  // Close the dropdown after navigating
  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  async function logout() {
    await fetch("/api/student/auth/logout", { method: "POST" });
    router.push("/student/login");
    router.refresh();
  }

  const isActive = (href) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* ---------- Left sidebar (desktop only) ---------- */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-neutral-200 flex-col">
        <div className="h-16 px-5 flex items-center border-b border-neutral-200">
          <Link href="/student/dashboard" className="flex items-center gap-3">
            <Logo size={36} />
            <div className="leading-tight">
              <p className="font-semibold text-sm">TMAS</p>
              <p className="text-[11px] text-neutral-500">Student Portal</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {sidebarNav.map((item) => {
            const Icon = item.icon;

            if (item.disabled) {
              return (
                <div
                  key={item.label}
                  aria-disabled="true"
                  title="Coming soon"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-400 cursor-not-allowed select-none"
                >
                  <Icon size={18} />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-100 text-neutral-500">
                    Soon
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-black text-white"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-black"
                )}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 text-[11px] text-neutral-400">
          Texas College of Management & IT
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* ---------- Top bar ---------- */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/student/dashboard" className="lg:hidden flex items-center gap-2">
              <Logo size={30} />
              <span className="font-semibold tracking-wide">TMAS</span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {topNav.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive(item.href)
                        ? "bg-black text-white"
                        : "text-neutral-600 hover:bg-neutral-100 hover:text-black"
                    )}
                  >
                    <Icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Profile dropdown (Logout lives here) */}
          <div className="relative">
            <button
              onClick={() => setMenu((m) => !m)}
              className="flex items-center gap-2 rounded-lg hover:bg-neutral-100 p-1.5"
              aria-haspopup="menu"
              aria-expanded={menu}
            >
              <div className="text-right leading-tight hidden sm:block">
                <p className="text-sm font-medium">{student?.name || "Loading..."}</p>
                <p className="text-xs text-neutral-500">{student?.lcid || ""}</p>
              </div>
              <Avatar name={student?.name} photo={student?.photo} size={36} />
              <ChevronDown size={14} className="text-neutral-500 hidden sm:block" />
            </button>

            {menu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 z-40 bg-white border border-neutral-200 rounded-xl shadow-lg overflow-hidden"
                >
                  <div className="p-4 flex items-center gap-3 border-b border-neutral-100">
                    <Avatar name={student?.name} photo={student?.photo} size={40} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{student?.name}</p>
                      <p className="text-xs text-neutral-500 truncate">{student?.lcid}</p>
                    </div>
                  </div>
                  <Link
                    href="/student/profile"
                    role="menuitem"
                    className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-neutral-50"
                  >
                    <User size={16} /> My profile
                  </Link>
                  <button
                    role="menuitem"
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left hover:bg-neutral-50 border-t border-neutral-100"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-4 sm:p-6 pb-28 lg:pb-6">{children}</main>
      </div>

      {/* ---------- Mobile / tablet bottom bar (no Logout) ---------- */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-neutral-200 flex"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {topNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex-1 flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium relative",
                active ? "text-black" : "text-neutral-400"
              )}
            >
              {active && <span className="absolute top-0 h-0.5 w-8 bg-black rounded-full" />}
              <Icon size={22} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}