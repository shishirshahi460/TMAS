"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGrid, LogOut, User, X } from "lucide-react";
import { navItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

// Shown in the bottom bar. Everything else goes under "More".
const MAIN = ["/dashboard", "/students", "/attendance", "/reports"];
const LABELS = { "/dashboard": "Home" };

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => res.success && setUser(res.user))
      .catch(() => {});
  }, []);

  // Close the sheet after navigating
  useEffect(() => {
    setMore(false);
  }, [pathname]);

  const visible = navItems.filter((item) => {
    if (item.superOnly) return !!user?.isSuper;
    if (item.perm) return !!user?.can?.[item.perm];
    return true;
  });

  const main = MAIN.map((href) => visible.find((i) => i.href === href)).filter(Boolean);
  const rest = visible.filter((i) => !MAIN.includes(i.href));
  const isActive = (href) => pathname === href || pathname.startsWith(href + "/");
  const moreActive =
    rest.some((i) => isActive(i.href)) || isActive("/profile");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="lg:hidden">
      {more && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMore(false)} />
          <div
            className="absolute inset-x-0 bottom-0 bg-white rounded-t-2xl p-5"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold">More</p>
              <button onClick={() => setMore(false)} aria-label="Close" className="p-1">
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {rest.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border p-4 text-xs font-medium",
                      isActive(item.href)
                        ? "bg-black text-white border-black"
                        : "border-neutral-200 text-neutral-700"
                    )}
                  >
                    <Icon size={22} />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/profile"
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border p-4 text-xs font-medium",
                  isActive("/profile")
                    ? "bg-black text-white border-black"
                    : "border-neutral-200 text-neutral-700"
                )}
              >
                <User size={22} />
                Profile
              </Link>
              <button
                onClick={logout}
                className="flex flex-col items-center gap-2 rounded-xl border border-neutral-200 p-4 text-xs font-medium text-neutral-700"
              >
                <LogOut size={22} />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-neutral-200 flex"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {main.map((item) => {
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
              {LABELS[item.href] || item.label}
            </Link>
          );
        })}
        <button
          onClick={() => setMore(true)}
          className={cn(
            "flex-1 flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium relative",
            moreActive ? "text-black" : "text-neutral-400"
          )}
        >
          {moreActive && <span className="absolute top-0 h-0.5 w-8 bg-black rounded-full" />}
          <LayoutGrid size={22} />
          More
        </button>
      </nav>
    </div>
  );
}