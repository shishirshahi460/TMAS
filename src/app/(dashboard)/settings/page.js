"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";
import { SHIFTS } from "@/lib/schedule";
import InstallApp from "@/components/layout/InstallApp";

const emptySession = { name: "", time: "", shift: "Morning" };

function Timetable() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptySession);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await (await fetch("/api/sessions")).json();
    if (res.success) setSessions(res.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(emptySession);
    setError("");
    setModal(true);
  }

  function openEdit(s) {
    setEditing(s);
    setForm({ name: s.name, time: s.time, shift: s.shift });
    setError("");
    setModal(true);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await (
      await fetch(editing ? `/api/sessions/${editing._id}` : "/api/sessions", {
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

  async function remove(s) {
    if (!confirm(`Delete session "${s.name}"?`)) return;
    const res = await (await fetch(`/api/sessions/${s._id}`, { method: "DELETE" })).json();
    if (!res.success) return alert(res.error);
    load();
  }

  return (
    <Card className="mt-4">
      <CardHeader
        title="Timetable"
        description="Class sessions and their timings. Each session is attended by one shift."
        action={<Button size="sm" onClick={openAdd}><Plus size={14} /> Add session</Button>}
      />
      <CardBody className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-10 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center py-8">No sessions yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="pb-2 font-medium">Session</th>
                <th className="pb-2 font-medium">Time</th>
                <th className="pb-2 font-medium">Shift</th>
                <th className="pb-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s._id} className="border-b border-neutral-100 last:border-0">
                  <td className="py-2.5 font-medium">{s.name}</td>
                  <td className="py-2.5 whitespace-nowrap">{s.time}</td>
                  <td className="py-2.5"><Badge>{s.shift}</Badge></td>
                  <td className="py-2.5">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)} title="Edit"><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(s)} title="Delete"><Trash2 size={14} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-xs text-neutral-400 mt-4">
          Course class days are set in Courses. Sessions that already have attendance records cannot be deleted or renamed.
        </p>
      </CardBody>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Session" : "Add Session"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}
          <Input label="Session name" required value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Morning Class" />
          <Input label="Time" required value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="e.g. 9:30 AM – 11:30 AM" />
          <Select label="Shift (who attends)" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
            {SHIFTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

export default function SettingsPage() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((r) => r.success && setUser(r.user));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg({ type: "", text: "" });

    if (form.newPassword !== form.confirm) {
      return setMsg({ type: "error", text: "New passwords do not match" });
    }

    setSaving(true);
    const res = await (
      await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      })
    ).json();
    setSaving(false);

    if (!res.success) return setMsg({ type: "error", text: res.error });
    setForm({ currentPassword: "", newPassword: "", confirm: "" });
    setMsg({ type: "success", text: "Password updated successfully" });
  }

  return (
    <div>
      <PageHeader title="Settings" description="Manage your account and the class timetable." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Profile" />
          <CardBody>
            <dl className="grid grid-cols-3 gap-y-3 text-sm">
              <dt className="text-neutral-500">Name</dt>
              <dd className="col-span-2 font-medium">{user?.name || "..."}</dd>
              <dt className="text-neutral-500">Email</dt>
              <dd className="col-span-2">{user?.email || "..."}</dd>
              <dt className="text-neutral-500">Role</dt>
              <dd className="col-span-2">{user?.roleLabel || "..."}</dd>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Change password" />
          <CardBody>
            <form onSubmit={submit} className="space-y-4">
              {msg.text && (
                <div
                  className={
                    msg.type === "error"
                      ? "p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm"
                      : "p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-neutral-800 text-sm"
                  }
                >
                  {msg.text}
                </div>
              )}
              <Input label="Current password" type="password" required value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
              <Input label="New password (min 6 characters)" type="password" required minLength={6} value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
              <Input label="Confirm new password" type="password" required value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
              <Button type="submit" disabled={saving}>{saving ? "Updating..." : "Update password"}</Button>
            </form>
          </CardBody>
        </Card>
      </div>

      <InstallApp />

      {user?.can?.manage_timetable && <Timetable />}
    </div>
  );
}