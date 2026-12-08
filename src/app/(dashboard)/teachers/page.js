"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";

const empty = {
  name: "",
  email: "",
  password: "",
  role: "teacher",
  courses: [],
  isActive: true,
};

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await (await fetch("/api/teachers")).json();
    if (res.success) setTeachers(res.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    fetch("/api/courses").then((r) => r.json()).then((r) => r.success && setCourses(r.data));
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(empty);
    setError("");
    setModal(true);
  }

  function openEdit(t) {
    setEditing(t);
    setForm({
      name: t.name,
      email: t.email,
      password: "",
      role: t.role,
      courses: (t.courses || []).map((c) => c._id),
      isActive: t.isActive,
    });
    setError("");
    setModal(true);
  }

  function toggleCourse(id) {
    setForm((f) => ({
      ...f,
      courses: f.courses.includes(id)
        ? f.courses.filter((c) => c !== id)
        : [...f.courses, id],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await (
      await fetch(editing ? `/api/teachers/${editing._id}` : "/api/teachers", {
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

  async function remove(t) {
    if (!confirm(`Delete ${t.name}?`)) return;
    const res = await (await fetch(`/api/teachers/${t._id}`, { method: "DELETE" })).json();
    if (!res.success) return alert(res.error);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Manage teacher accounts and course assignments."
        action={<Button onClick={openAdd}><Plus size={16} /> Add Teacher</Button>}
      />

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : teachers.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">No teachers yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Name</th>
                <th className="p-4 font-medium">Email</th>
                <th className="p-4 font-medium">Role</th>
                <th className="p-4 font-medium">Courses</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 font-medium">{t.name}</td>
                  <td className="p-4">{t.email}</td>
                  <td className="p-4 capitalize">{t.role}</td>
                  <td className="p-4">
                    {t.role === "admin"
                      ? <span className="text-neutral-400">All</span>
                      : (t.courses || []).map((c) => c.name).join(", ") || <span className="text-neutral-400">None</span>}
                  </td>
                  <td className="p-4">
                    <Badge variant={t.isActive ? "Present" : "Absent"}>
                      {t.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(t)} title="Edit"><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(t)} title="Delete"><Trash2 size={14} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Teacher" : "Add Teacher"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}
          <Input label="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input
            label={editing ? "New password (leave blank to keep current)" : "Password (min 6 characters)"}
            type="password"
            required={!editing}
            minLength={editing && !form.password ? undefined : 6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="teacher">Teacher</option>
            <option value="admin">Admin</option>
          </Select>

          {form.role === "teacher" && (
            <div>
              <p className="block text-sm font-medium mb-1.5">Assigned courses</p>
              <div className="space-y-2 border border-neutral-200 rounded-lg p-3">
                {courses.length === 0 && <p className="text-sm text-neutral-500">No courses available.</p>}
                {courses.map((c) => (
                  <label key={c._id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.courses.includes(c._id)}
                      onChange={() => toggleCourse(c._id)}
                      className="accent-black"
                    />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-black"
            />
            Account active (inactive users cannot log in)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}