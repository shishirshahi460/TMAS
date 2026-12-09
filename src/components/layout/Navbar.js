"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, LogOut } from "lucide-react";
import Avatar from "@/components/ui/Avatar";

export default function Navbar({ onMenuClick }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setUser(res.user);
      })
      .catch(() => {});

    // Profile page announces changes so the navbar updates without a refresh
    const onUpdate = (e) => setUser((u) => (u ? { ...u, ...e.detail } : u));
    window.addEventListener("tmas:profile-updated", onUpdate);
    return () => window.removeEventListener("tmas:profile-updated", onUpdate);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <button
        className="hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="text-sm text-neutral-500">
        <span className="lg:hidden font-semibold text-black tracking-wide">TMAS</span>
        <span className="hidden lg:inline">Multimedia Production Department</span>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-lg hover:bg-neutral-100 p-1 -m-1"
          title="My profile"
        >
          <div className="text-right leading-tight hidden sm:block">
            <p className="text-sm font-medium">{user?.name || "Loading..."}</p>
            <p className="text-xs text-neutral-500">{user?.roleLabel || ""}</p>
          </div>
          <Avatar name={user?.name} photo={user?.photo} size={36} />
        </Link>
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600"
          aria-label="Logout"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}