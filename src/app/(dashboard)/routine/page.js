"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Toast from "@/components/ui/Toast";
import { Input, Select } from "@/components/ui/Field";
import { WEEKDAYS } from "@/lib/schedule";
import { cn } from "@/lib/utils";

const emptyForm = { course: "", days: [], sessions: [], day: 0, session: "", note: "" };

export default function RoutinePage() {
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch("/api/routine")).json();
      if (res.success) setItems(res.data);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    fetch("/api/courses").then((r) => r.json()).then((r) => r.success && setCourses(r.data));
    fetch("/api/sessions").then((r) => r.json()).then((r) => r.success && setSessions(r.data));
    fetch("/api/auth/me").then((r) => r.json()).then((r) => setCanEdit(!!r.user?.can?.manage_timetable));
  }, [load]);

  const visible = useMemo(
    () => items.filter((i) => !filter || i.course._id === filter),
    [items, filter]
  );

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm, course: filter || courses[0]?._id || "" });
    setError("");
    setModal(true);
  }

  function openEdit(r) {
    setEditing(r);
    setForm({
      ...emptyForm,
      course: r.course._id,
      day: r.day,
      session: r.session._id,
      note: r.note,
    });
    setError("");
    setModal(true);
  }

  function toggle(field, value) {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter((x) => x !== value) : [...f[field], value],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    if (!editing && (form.days.length === 0 || form.sessions.length === 0)) {
      return setError("Select at least one day and one session");
    }
    setSaving(true);
    try {
      const res = await (
        await fetch(editing ? `/api/routine/${editing._id}` : "/api/routine", {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editing
              ? { course: form.course, day: form.day, session: form.session, note: form.note }
              : { course: form.course, days: form.days, sessions: form.sessions, note: form.note }
          ),
        })
      ).json();
      if (!res.success) return setError(res.error);
      setModal(false);
      setToast({ type: "success", text: "Routine saved." });
      load();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(r) {
    if (!confirm(`Remove ${r.course.name} on ${WEEKDAYS[r.day].long} (${r.session.name})?`)) return;
    const res = await (await fetch(`/api/routine/${r._id}`, { method: "DELETE" })).json();
    if (!res.success) return setToast({ type: "error", text: res.error });
    setToast({ type: "success", text: "Routine entry removed." });
    load();
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Routine"
        description="Weekly class routine. Changes appear in the Student Portal automatically."
        action={
          canEdit && (
            <Button onClick={openAdd} disabled={courses.length === 0 || sessions.length === 0}>
              <Plus size={16} /> Add routine
            </Button>
          )
        }
      />

      <Card className="p-4 mb-4 max-w-sm">
        <Select label="Course" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All courses</option>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </Select>
      </Card>

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Day</th>
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Session</th>
                <th className="p-4 font-medium">Time</th>
                <th className="p-4 font-medium">Note</th>
                {canEdit && <th className="p-4 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {WEEKDAYS.map((d) => {
                const rows = visible
                  .filter((i) => i.day === d.value)
                  .sort(
                    (a, b) =>
                      a.course.name.localeCompare(b.course.name) || a.session.order - b.session.order
                  );

                if (rows.length === 0) {
                  return (
                    <tr key={d.value} className="border-b border-neutral-100">
                      <td className="p-4 font-medium">{d.long}</td>
                      <td className="p-4 text-neutral-400" colSpan={canEdit ? 5 : 4}>
                        No scheduled class
                      </td>
                    </tr>
                  );
                }

                return rows.map((r, i) => (
                  <tr key={r._id} className="border-b border-neutral-100">
                    <td className="p-4 font-medium">{i === 0 ? d.long : ""}</td>
                    <td className="p-4">{r.course.name}</td>
                    <td className="p-4 whitespace-nowrap">{r.session.name}</td>
                    <td className="p-4 whitespace-nowrap">{r.session.time}</td>
                    <td className="p-4 text-neutral-500">{r.note || "-"}</td>
                    {canEdit && (
                      <td className="p-4">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(r)} title="Edit"><Pencil size={14} /></Button>
                          <Button variant="ghost" size="sm" onClick={() => remove(r)} title="Delete"><Trash2 size={14} /></Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ));
              })}
            </tbody>
          </table>
        )}
      </Card>

      <p className="text-xs text-neutral-400 mt-3">
        Session timings are managed in Settings &gt; Timetable. Saving a routine also sets the class days used by Attendance and QR Attendance.
      </p>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit routine" : "Add routine"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}

          <Select label="Course" required value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>

          {editing ? (
            <>
              <Select label="Day" value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}>
                {WEEKDAYS.map((d) => <option key={d.value} value={d.value}>{d.long}</option>)}
              </Select>
              <Select label="Session" required value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
                {sessions.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.time})</option>)}
              </Select>
            </>
          ) : (
            <>
              <div>
                <p className="block text-sm font-medium mb-1.5">Days</p>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggle("days", d.value)}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                        form.days.includes(d.value)
                          ? "bg-black text-white border-black"
                          : "bg-white text-neutral-600 border-neutral-300 hover:bg-neutral-100"
                      )}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="block text-sm font-medium mb-1.5">Sessions</p>
                <div className="space-y-2 border border-neutral-200 rounded-lg p-3">
                  {sessions.map((s) => (
                    <label key={s._id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.sessions.includes(s._id)}
                        onChange={() => toggle("sessions", s._id)}
                        className="accent-black"
                      />
                      {s.name} <span className="text-neutral-400">({s.time})</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          <Input
            label="Note (optional, e.g. room or topic)"
            maxLength={200}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}