"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import Logo from "@/components/student/Logo";
import { navItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setUser(res.user);
      })
      .catch(() => {});
  }, []);

  // Hiding menu items is only for convenience; the API enforces the real rules.
  const visibleItems = navItems.filter((item) => {
    if (item.superOnly) return !!user?.isSuper;
    if (item.perm) return !!user?.can?.[item.perm];
    return true;
  });

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-navy flex flex-col transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <span className="bg-white rounded-lg p-1 flex">
              <Logo size={30} />
            </span>
            <div className="leading-tight">
              <p className="font-semibold text-sm text-white">TMAS</p>
              <p className="text-[11px] text-white/60">Multimedia Dept.</p>
            </div>
          </div>
          <button className="lg:hidden p-1 text-white" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors",
                  active
                    ? "bg-brand text-white"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-[11px] text-white/50">
          Texas College of Management & IT
        </div>
      </aside>
    </>
  );
}