"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

export default function NotificationBell({ href, endpoint }) {
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch(`${endpoint}?summary=1`)).json();
      if (res.success) setUnread(res.unread);
    } catch {}
  }, [endpoint]);

  useEffect(() => {
    load();
    const id = setInterval(load, 60_000);
    window.addEventListener("tmas:notifications-updated", load);
    return () => {
      clearInterval(id);
      window.removeEventListener("tmas:notifications-updated", load);
    };
  }, [load]);

  return (
    <Link
      href={href}
      className="relative p-2 rounded-lg hover:bg-neutral-100 text-neutral-600"
      aria-label={unread ? `${unread} unread notifications` : "Notifications"}
      title="Notifications"
    >
      <Bell size={20} />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[10px] font-semibold flex items-center justify-center">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}