"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2, Plus } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { Input, Select } from "@/components/ui/Field";
import { todayString } from "@/lib/date";

export default function ClassChangesPage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ course: "", date: todayString(), session: "", type: "cancelled", reason: "" });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch("/api/class-changes")).json();
      if (res.success) setList(res.data);
      else setToast({ type: "error", text: res.error });
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    fetch("/api/courses").then((r) => r.json()).then((r) => {
      if (r.success) {
        setCourses(r.data);
        setForm((f) => ({ ...f, course: r.data[0]?._id || "" }));
      }
    });
    fetch("/api/sessions").then((r) => r.json()).then((r) => {
      if (r.success) {
        setSessions(r.data);
        setForm((f) => ({ ...f, session: r.data[0]?.name || "" }));
      }
    });
  }, [load]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await (
        await fetch("/api/class-changes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        })
      ).json();
      if (!res.success) return setToast({ type: "error", text: res.error });
      setToast({ type: "success", text: "Saved. Students were notified." });
      setForm((f) => ({ ...f, reason: "" }));
      load();
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function remove(c) {
    if (!confirm("Remove this change?")) return;
    const res = await (await fetch(`/api/class-changes/${c._id}`, { method: "DELETE" })).json();
    if (!res.success) return setToast({ type: "error", text: res.error });
    load();
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Class Changes"
        description="Cancelled classes are not counted as absences. To reschedule, cancel the original class and add an extra class on the new date."
      />

      <Card className="mb-4">
        <CardHeader title="New change" />
        <CardBody>
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Select label="Course" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Input label="Date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Select label="Session" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
              {sessions.map((s) => <option key={s._id} value={s.name}>{s.name} ({s.time})</option>)}
            </Select>
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="cancelled">Cancelled</option>
              <option value="extra">Extra / rescheduled class</option>
            </Select>
            <Button type="submit" disabled={saving || !form.course || !form.session}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Save
            </Button>
            <div className="sm:col-span-2 lg:col-span-5">
              <Input label="Reason (optional)" maxLength={200} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
          </form>
        </CardBody>
      </Card>

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : list.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-12">No changes yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Session</th>
                <th className="p-4 font-medium">Type</th>
                <th className="p-4 font-medium">Reason</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 whitespace-nowrap">{c.date}</td>
                  <td className="p-4">{c.course}</td>
                  <td className="p-4">{c.session}</td>
                  <td className="p-4"><Badge variant={c.type === "cancelled" ? "Absent" : "Present"}>{c.type === "cancelled" ? "Cancelled" : "Extra"}</Badge></td>
                  <td className="p-4 text-neutral-500">{c.reason || "-"}</td>
                  <td className="p-4 text-right">
                    <Button variant="ghost" size="sm" onClick={() => remove(c)} title="Remove"><Trash2 size={14} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}