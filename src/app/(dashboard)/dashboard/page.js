"use client";

import { useEffect, useState } from "react";
import { Loader2, User } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import AppGrid from "@/components/ui/AppGrid";
import { navItems } from "@/lib/navigation";

export default function HomePage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => res.success && setUser(res.user))
      .catch(() => {});
  }, []);

  if (!user) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin mr-2" size={20} /> Loading...
      </div>
    );
  }

  // Same visibility rules as the sidebar. The APIs still enforce the real permissions.
  const gridItems = [
    ...navItems.filter((item) => {
      if (item.href === "/dashboard" || item.href === "/overview") return false;
      if (item.superOnly) return !!user.isSuper;
      if (item.perm) return !!user.can?.[item.perm];
      return true;
    }),
    { label: "Profile", href: "/profile", icon: User },
  ];

  const firstName = user.name?.split(" ")[0] || "";

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="Multimedia Production Department"
      />
      <AppGrid items={gridItems} />
    </div>
  );
}