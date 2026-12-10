"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { Input, Select } from "@/components/ui/Field";

const TYPES = ["Leave", "Attendance correction", "Other"];
// Reuses the existing badge styles: Approved = dark, Rejected = outlined, Pending = grey
const badgeFor = { Approved: "Present", Rejected: "Absent", Pending: "Late" };
const empty = { type: "Leave", subject: "", message: "" };

export default function StudentRequestsPage() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch("/api/student/requests")).json();
      if (res.success) setList(res.data);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e) {
    e.preventDefault();
    setToast(null);
    setSaving(true);
    try {
      const res = await (
        await fetch("/api/student/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        })
      ).json();
      if (!res.success) {
        setToast({ type: "error", text: res.error || "Could not submit request." });
        return;
      }
      setForm(empty);
      setToast({ type: "success", text: "Request submitted successfully." });
      load();
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader title="Request" description="Submit a request to the administration." />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader title="New request" />
          <CardBody>
            <form onSubmit={submit} className="space-y-4">
              <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Input
                label="Subject"
                required
                minLength={3}
                maxLength={120}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
              <div>
                <label className="block text-sm font-medium mb-1.5">Message</label>
                <textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {saving ? "Submitting..." : "Submit request"}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="My requests" />
          <CardBody>
            {loading ? (
              <div className="flex justify-center py-10 text-neutral-500"><Loader2 className="animate-spin" /></div>
            ) : list.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-10">No requests yet.</p>
            ) : (
              <ul className="space-y-3">
                {list.map((r) => (
                  <li key={r._id} className="rounded-lg border border-neutral-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{r.subject}</p>
                        <p className="text-xs text-neutral-400">
                          {r.type} &nbsp;|&nbsp; {new Date(r.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={badgeFor[r.status]}>{r.status}</Badge>
                    </div>
                    <p className="text-sm text-neutral-600 mt-2 whitespace-pre-wrap">{r.message}</p>
                    {r.reply && (
                      <div className="mt-3 rounded-lg bg-neutral-100 p-3 text-sm">
                        <p className="text-xs text-neutral-500 mb-1">Reply</p>
                        {r.reply}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}