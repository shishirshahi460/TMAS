"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

const FILTERS = ["Pending", "Approved", "Rejected", "All"];
// Reuses existing badge styles: Approved = dark, Rejected = outlined, Pending = grey
const badgeFor = { Approved: "Present", Rejected: "Absent", Pending: "Late" };

export default function RequestsAdminPage() {
  const [filter, setFilter] = useState("Pending");
  const [list, setList] = useState([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = filter === "All" ? "" : `?status=${filter}`;
      const res = await (await fetch(`/api/requests${q}`)).json();
      if (res.success) {
        setList(res.data);
        setPending(res.pending);
        setPageError("");
      } else setPageError(res.error);
    } catch {
      setPageError("Could not load requests");
    }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const draftOf = (r) => drafts[r._id] ?? { status: r.status, reply: r.reply };
  const setDraft = (r, patch) => setDrafts((d) => ({ ...d, [r._id]: { ...draftOf(r), ...patch } }));

  async function save(r, status) {
    const d = draftOf(r);
    setSavingId(r._id);
    try {
      const res = await (
        await fetch(`/api/requests/${r._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: status || d.status, reply: d.reply }),
        })
      ).json();
      if (!res.success) return setToast({ type: "error", text: res.error });
      setDrafts((x) => {
        const { [r._id]: _, ...rest } = x;
        return rest;
      });
      setToast({ type: "success", text: "Saved. The student has been notified." });
      load();
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Student Requests"
        description={`${pending} pending. Approve, reject or reply. The student is notified.`}
      />

      <div className="flex flex-wrap gap-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
              filter === f
                ? "bg-black text-white border-black"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-100"
            )}
          >
            {f}
            {f === "Pending" && pending > 0 ? ` (${pending})` : ""}
          </button>
        ))}
      </div>

      {pageError && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{pageError}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
      ) : list.length === 0 ? (
        <Card><p className="text-center text-sm text-neutral-500 py-16">No requests here.</p></Card>
      ) : (
        <div className="space-y-3">
          {list.map((r) => {
            const d = draftOf(r);
            const busy = savingId === r._id;
            return (
              <Card key={r._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">{r.subject}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {r.student.name} ({r.student.lcid}) | {r.student.course}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {r.type} | {new Date(r.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={badgeFor[r.status]}>{r.status}</Badge>
                </div>

                <p className="text-sm text-neutral-700 mt-3 whitespace-pre-wrap">{r.message}</p>

                <div className="mt-4">
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Reply (optional)</label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={d.reply}
                    onChange={(e) => setDraft(r, { reply: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" disabled={busy} onClick={() => save(r, "Approved")}>Approve</Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => save(r, "Rejected")}>Reject</Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => save(r, r.status)}>
                    {busy ? "Saving..." : "Save reply only"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}