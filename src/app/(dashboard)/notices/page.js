"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Send } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { Input } from "@/components/ui/Field";
import { cn } from "@/lib/utils";

const AUDIENCES = [
  { value: "students", label: "All Students" },
  { value: "teachers", label: "All Teachers" },
  { value: "admins", label: "All Admins" },
  { value: "everyone", label: "Students, Teachers and Admins" },
  { value: "selected", label: "Selected people" },
];

const empty = { title: "", message: "", audience: "students", studentIds: [], staffIds: [] };

function Picker({ title, items, selected, onToggle }) {
  const [q, setQ] = useState("");
  const shown = items.filter(
    (i) => !q || `${i.name} ${i.sub || ""}`.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-sm font-medium">{title}</p>
        <span className="text-xs text-neutral-400">{items.filter((i) => selected.includes(i._id)).length} selected</span>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search"
        className="w-full mb-2 px-3 py-1.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
      />
      <div className="max-h-40 overflow-y-auto border border-neutral-200 rounded-lg p-2 space-y-1">
        {shown.length === 0 && <p className="text-xs text-neutral-400 p-1">Nobody found.</p>}
        {shown.map((i) => (
          <label key={i._id} className="flex items-center gap-2 text-sm cursor-pointer px-1 py-0.5">
            <input
              type="checkbox"
              checked={selected.includes(i._id)}
              onChange={() => onToggle(i._id)}
              className="accent-black"
            />
            {i.name} {i.sub && <span className="text-xs text-neutral-400">{i.sub}</span>}
          </label>
        ))}
      </div>
    </div>
  );
}

export default function NoticesPage() {
  const [list, setList] = useState([]);
  const [recipients, setRecipients] = useState({ students: [], staff: [] });
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch("/api/notices")).json();
      if (res.success) setList(res.data);
      else setPageError(res.error);
    } catch {
      setPageError("Could not load notices");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    fetch("/api/notices/recipients")
      .then((r) => r.json())
      .then((r) => r.success && setRecipients(r));
  }, [load]);

  function openAdd() {
    setEditing(null);
    setForm(empty);
    setError("");
    setModal(true);
  }

  function openEdit(n) {
    setEditing(n);
    setForm({
      title: n.title,
      message: n.message,
      audience: n.audience,
      studentIds: n.studentIds,
      staffIds: n.staffIds,
    });
    setError("");
    setModal(true);
  }

  function toggle(field, id) {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(id) ? f[field].filter((x) => x !== id) : [...f[field], id],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await (
        await fetch(editing ? `/api/notices/${editing._id}` : "/api/notices", {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        })
      ).json();
      if (!res.success) return setError(res.error);
      setModal(false);
      setToast({ type: "success", text: editing ? "Notice updated." : "Notice sent." });
      load();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(n) {
    if (!confirm(`Delete notice "${n.title}"? It will disappear for all recipients.`)) return;
    const res = await (await fetch(`/api/notices/${n._id}`, { method: "DELETE" })).json();
    if (!res.success) return setToast({ type: "error", text: res.error });
    setToast({ type: "success", text: "Notice deleted." });
    load();
  }

  const audienceLabel = (n) =>
    n.audience === "selected"
      ? `${n.studentIds.length} student(s), ${n.staffIds.length} staff`
      : AUDIENCES.find((a) => a.value === n.audience)?.label;

  const teachers = recipients.staff.filter((s) => s.role === "teacher");
  const admins = recipients.staff.filter((s) => s.role !== "teacher");

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Notices"
        description="Send announcements to students, teachers and admins. History is kept below."
        action={<Button onClick={openAdd}><Plus size={16} /> New notice</Button>}
      />

      {pageError && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{pageError}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
      ) : list.length === 0 ? (
        <Card><p className="text-center text-sm text-neutral-500 py-16">No notices sent yet.</p></Card>
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <Card key={n._id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{n.title}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {n.by} | {new Date(n.createdAt).toLocaleString()}
                    {n.editedAt && " | edited"}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(n)} title="Edit"><Pencil size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(n)} title="Delete"><Trash2 size={14} /></Button>
                </div>
              </div>
              <p className="text-sm text-neutral-600 mt-2 whitespace-pre-wrap">{n.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge>{audienceLabel(n)}</Badge>
                <span className="text-xs text-neutral-400">Read by {n.readCount}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit notice" : "New notice"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}

          <Input
            label="Title"
            required
            minLength={3}
            maxLength={120}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium mb-1.5">Message</label>
            <textarea
              required
              maxLength={2000}
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
            />
          </div>

          <div>
            <p className="block text-sm font-medium mb-1.5">Send to</p>
            <div className="space-y-1.5">
              {AUDIENCES.map((a) => (
                <label
                  key={a.value}
                  className={cn(
                    "flex items-center gap-2 text-sm cursor-pointer rounded-lg border px-3 py-2",
                    form.audience === a.value ? "border-black bg-neutral-50" : "border-neutral-200"
                  )}
                >
                  <input
                    type="radio"
                    name="audience"
                    checked={form.audience === a.value}
                    onChange={() => setForm({ ...form, audience: a.value })}
                    className="accent-black"
                  />
                  {a.label}
                </label>
              ))}
            </div>
          </div>

          {form.audience === "selected" && (
            <div className="space-y-4">
              <Picker title="Students" items={recipients.students} selected={form.studentIds} onToggle={(id) => toggle("studentIds", id)} />
              <Picker title="Teachers" items={teachers} selected={form.staffIds} onToggle={(id) => toggle("staffIds", id)} />
              <Picker title="Admins" items={admins} selected={form.staffIds} onToggle={(id) => toggle("staffIds", id)} />
            </div>
          )}

          {editing && (
            <p className="text-xs text-neutral-500">
              Saving changes marks this notice as unread again for all recipients.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : <><Send size={16} /> {editing ? "Save changes" : "Send notice"}</>}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}