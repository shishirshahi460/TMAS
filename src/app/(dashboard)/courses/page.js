"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { Input } from "@/components/ui/Field";
import { WEEKDAYS, formatDays } from "@/lib/schedule";
import { cn } from "@/lib/utils";

const empty = { name: "", code: "", description: "", scheduleDays: [] };

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await (await fetch("/api/courses")).json();
    if (res.success) setCourses(res.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    fetch("/api/auth/me").then((r) => r.json()).then((r) => setIsAdmin(!!r.user?.can?.manage_courses));
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(empty);
    setError("");
    setModal(true);
  }

  function openEdit(c) {
    setEditing(c);
    setForm({
      name: c.name,
      code: c.code || "",
      description: c.description || "",
      scheduleDays: c.scheduleDays || [],
    });
    setError("");
    setModal(true);
  }

  function toggleDay(d) {
    setForm((f) => ({
      ...f,
      scheduleDays: f.scheduleDays.includes(d)
        ? f.scheduleDays.filter((x) => x !== d)
        : [...f.scheduleDays, d],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await (
      await fetch(editing ? `/api/courses/${editing._id}` : "/api/courses", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
    ).json();
    setSaving(false);
    if (!res.success) return setError(res.error);
    setModal(false);
    load();
  }

  async function remove(c) {
    if (!confirm(`Delete course "${c.name}"?`)) return;
    const res = await (await fetch(`/api/courses/${c._id}`, { method: "DELETE" })).json();
    if (!res.success) return alert(res.error);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Multimedia courses offered by the department."
        action={isAdmin && <Button onClick={openAdd}><Plus size={16} /> Add Course</Button>}
      />

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : courses.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">
            No courses yet.{isAdmin && " Click Add Course to create one."}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Class days</th>
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Students</th>
                {isAdmin && <th className="p-4 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 font-medium">{c.name}</td>
                  <td className="p-4 whitespace-nowrap">{formatDays(c.scheduleDays)}</td>
                  <td className="p-4 text-neutral-500">{c.code || "-"}</td>
                  <td className="p-4">{c.studentCount}</td>
                  {isAdmin && (
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(c)}><Pencil size={14} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(c)}><Trash2 size={14} /></Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Course" : "Add Course"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}
          <Input label="Course name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Code (optional)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. VE" />
          <Input label="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div>
            <p className="block text-sm font-medium mb-1.5">Class days</p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                    form.scheduleDays.includes(d.value)
                      ? "bg-black text-white border-black"
                      : "bg-white text-neutral-600 border-neutral-300 hover:bg-neutral-100"
                  )}
                >
                  {d.short}
                </button>
              ))}
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">Leave all unselected to allow attendance on any day.</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}