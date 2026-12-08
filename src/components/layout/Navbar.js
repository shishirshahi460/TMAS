"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, LogOut } from "lucide-react";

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
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initial = user?.name?.charAt(0).toUpperCase() || "?";

  return (
    <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <button
        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-neutral-100"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="hidden lg:block text-sm text-neutral-500">
        Multimedia Production Department
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right leading-tight hidden sm:block">
          <p className="text-sm font-medium">{user?.name || "Loading..."}</p>
          <p className="text-xs text-neutral-500 capitalize">{user?.role || ""}</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-neutral-900 text-white flex items-center justify-center text-sm font-semibold">
          {initial}
        </div>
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