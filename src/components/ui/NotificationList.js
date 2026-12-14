"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function NotificationList({ endpoint }) {
  const [list, setList] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch(endpoint)).json();
      if (res.success) {
        setList(res.data);
        setUnread(res.unread);
      }
    } catch {}
    setLoading(false);
  }, [endpoint]);

  useEffect(() => {
    load();
  }, [load]);

  async function put(body) {
    await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    window.dispatchEvent(new Event("tmas:notifications-updated"));
  }

  async function toggle(n) {
    const opening = open !== n._id;
    setOpen(opening ? n._id : null);
    if (opening && !n.read) {
      setList((l) => l.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      await put({ id: n._id });
    }
  }

  async function markAll() {
    setList((l) => l.map((x) => ({ ...x, read: true })));
    setUnread(0);
    await put({ all: true });
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You are all caught up."}
        action={
          unread > 0 && (
            <Button variant="secondary" onClick={markAll}>
              <CheckCheck size={16} /> Mark all as read
            </Button>
          )
        }
      />

      {loading ? (
        <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
      ) : list.length === 0 ? (
        <Card><p className="text-center text-sm text-neutral-500 py-16">No notifications yet.</p></Card>
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <Card key={n._id} className={cn(!n.read && "border-black")}>
              <button type="button" onClick={() => toggle(n)} className="w-full text-left p-4">
                <p className={cn("text-sm", n.read ? "font-medium" : "font-semibold")}>
                  {!n.read && <span className="inline-block w-2 h-2 rounded-full bg-black mr-2 align-middle" />}
                  {n.title}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Administration | {new Date(n.editedAt || n.createdAt).toLocaleString()}
                  {n.editedAt && " (edited)"}
                </p>
                <p className={cn("text-sm text-neutral-600 mt-2 whitespace-pre-wrap", open !== n._id && "line-clamp-2")}>
                  {n.message}
                </p>
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}