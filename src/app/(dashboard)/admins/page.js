"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Input } from "@/components/ui/Field";
import { PERMISSIONS } from "@/lib/roles";

const empty = { name: "", email: "", password: "", permissions: [], isActive: true };

export default function AdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await (await fetch("/api/admins")).json();
    if (res.success) setAdmins(res.data);
    else setPageError(res.error);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(empty);
    setError("");
    setModal(true);
  }

  function openEdit(a) {
    setEditing(a);
    setForm({
      name: a.name,
      email: a.email,
      password: "",
      permissions: a.permissions || [],
      isActive: a.isActive,
    });
    setError("");
    setModal(true);
  }

  function togglePerm(key) {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(key)
        ? f.permissions.filter((p) => p !== key)
        : [...f.permissions, key],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await (
      await fetch(editing ? `/api/admins/${editing._id}` : "/api/admins", {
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

  async function remove(a) {
    if (!confirm(`Delete admin ${a.name}?`)) return;
    const res = await (await fetch(`/api/admins/${a._id}`, { method: "DELETE" })).json();
    if (!res.success) return alert(res.error);
    load();
  }

  const labelOf = (key) => PERMISSIONS.find((p) => p.key === key)?.label || key;

  return (
    <div>
      <PageHeader
        title="Admins"
        description="Create admin accounts and choose what each admin can manage. Super Admin only."
        action={<Button onClick={openAdd}><Plus size={16} /> Add Admin</Button>}
      />

      {pageError && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{pageError}</div>
      )}

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : admins.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">No admins yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Name</th>
                <th className="p-4 font-medium">Email</th>
                <th className="p-4 font-medium">Permissions</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 font-medium">{a.name}</td>
                  <td className="p-4">{a.email}</td>
                  <td className="p-4">
                    {(a.permissions || []).length === 0 ? (
                      <span className="text-neutral-400">None</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {a.permissions.map((p) => <Badge key={p}>{labelOf(p)}</Badge>)}
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant={a.isActive ? "Present" : "Absent"}>
                      {a.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(a)} title="Edit"><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(a)} title="Delete"><Trash2 size={14} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Admin" : "Add Admin"}>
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

          <div>
            <p className="block text-sm font-medium mb-1.5">Permissions</p>
            <div className="space-y-2 border border-neutral-200 rounded-lg p-3">
              {PERMISSIONS.map((p) => (
                <label key={p.key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(p.key)}
                    onChange={() => togglePerm(p.key)}
                    className="accent-black"
                  />
                  {p.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">
              Admins can always view students, record attendance and generate reports. Only a Super Admin can manage other admins.
            </p>
          </div>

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