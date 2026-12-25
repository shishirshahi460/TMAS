"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2, Trash2, Upload, FileText } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { Input, Select } from "@/components/ui/Field";

const CATEGORIES = ["Notes", "Slides", "Assignment", "Other"];
const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function MaterialsPage() {
  const fileRef = useRef(null);
  const [courses, setCourses] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: "", category: "Notes", course: "" });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const res = await (await fetch("/api/materials")).json();
      if (res.success) setList(res.data);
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
  }, [load]);

  async function upload(e) {
    e.preventDefault();
    if (!file) return setToast({ type: "error", text: "Choose a file" });
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", form.title);
      fd.append("category", form.category);
      fd.append("course", form.course);
      const res = await (await fetch("/api/materials", { method: "POST", body: fd })).json();
      if (!res.success) return setToast({ type: "error", text: res.error });
      setToast({ type: "success", text: "Uploaded. Enrolled students were notified." });
      setForm((f) => ({ ...f, title: "" }));
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch {
      setToast({ type: "error", text: "Upload failed. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function remove(m) {
    if (!confirm(`Delete "${m.title}"?`)) return;
    const res = await (await fetch(`/api/materials/${m._id}`, { method: "DELETE" })).json();
    if (!res.success) return setToast({ type: "error", text: res.error });
    load();
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader title="Study Materials" description="Upload files for your courses. Enrolled students can download them." />

      <Card className="mb-4">
        <CardHeader title="Upload a file" description="PDF, Word, PowerPoint, Excel, text, image or zip. Maximum 4 MB." />
        <CardBody>
          <form onSubmit={upload} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <Input label="Title" required minLength={2} maxLength={120} value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Select label="Course" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <div className="flex gap-2">
              <input ref={fileRef} type="file" className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp,.zip"
                onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <Button type="button" variant="secondary" className="flex-1 truncate" onClick={() => fileRef.current?.click()}>
                <FileText size={16} /> {file ? file.name : "Choose file"}
              </Button>
              <Button type="submit" disabled={saving || !file || !form.course}>
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : list.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-12">No materials uploaded yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Title</th>
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium">Size</th>
                <th className="p-4 font-medium">Uploaded</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 font-medium">
                    {m.title}
                    <span className="block text-xs text-neutral-400 font-normal">{m.fileName}</span>
                  </td>
                  <td className="p-4">{m.course}</td>
                  <td className="p-4"><Badge>{m.category}</Badge></td>
                  <td className="p-4 whitespace-nowrap">{kb(m.size)}</td>
                  <td className="p-4 whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleDateString()}
                    <span className="block text-xs text-neutral-400">{m.by}</span>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <a href={`/api/materials/${m._id}/file`} title="Download"
                        className="inline-flex items-center rounded-[10px] px-3 py-1.5 text-neutral-600 hover:bg-neutral-100">
                        <Download size={14} />
                      </a>
                      <Button variant="ghost" size="sm" onClick={() => remove(m)} title="Delete"><Trash2 size={14} /></Button>
                    </div>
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