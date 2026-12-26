"use client";
import Link from "next/link";
import { Upload } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Eye, Search, Loader2, KeyRound, Wand2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";

const empty = { name: "", lcid: "", phone: "", semester: "1", courses: [], faculty: "", sessions: [] };

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

const sessionText = (s) => (s.sessions?.length ? s.sessions.join(", ") : `${s.shift || "Morning"} (shift)`);
const courseList = (s) => (s.courses?.length ? s.courses : s.course ? [s.course] : []);
const courseText = (s) => courseList(s).map((c) => c.name).join(", ") || "-";

const PAGE_SIZE = 20;

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [canAccounts, setCanAccounts] = useState(false);

  const [q, setQ] = useState("");
  const [fCourse, setFCourse] = useState("");
  const [fSemester, setFSemester] = useState("");
  const [fFaculty, setFFaculty] = useState("");
  const [fSession, setFSession] = useState("");

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);

  const [acct, setAcct] = useState(null);
  const [acctForm, setAcctForm] = useState({ password: "", active: true });
  const [acctError, setAcctError] = useState("");
  const [acctSaving, setAcctSaving] = useState(false);

  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  // Back to page 1 whenever a filter changes
  useEffect(() => {
    setPage(1);
  }, [q, fCourse, fSemester, fFaculty, fSession]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (fCourse) params.set("course", fCourse);
    if (fSemester) params.set("semester", fSemester);
    if (fFaculty) params.set("faculty", fFaculty);
    if (fSession) params.set("session", fSession);
    const res = await (await fetch(`/api/students?${params}`)).json();
    if (res.success) {
      setStudents(res.data);
      setFaculties(res.faculties || []);
    }
    setLoading(false);
  }, [q, fCourse, fSemester, fFaculty, fSession]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    fetch("/api/courses").then((r) => r.json()).then((r) => r.success && setCourses(r.data));
    fetch("/api/sessions").then((r) => r.json()).then((r) => r.success && setSessions(r.data));
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((r) => setCanAccounts(!!r.user?.can?.manage_student_accounts));
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ ...empty, courses: courses[0] ? [courses[0]._id] : [] });
    setError("");
    setModal(true);
  }

  function openEdit(s) {
    setEditing(s);
    const fallback = sessions.filter((x) => x.shift === (s.shift === "Day" ? "Day" : "Morning")).map((x) => x.name);
    // A teacher can only change the courses they teach; others are kept by the server
    const mine = new Set(courses.map((c) => c._id));
    setForm({
      name: s.name,
      lcid: s.lcid,
      phone: s.phone,
      semester: String(s.semester),
      courses: courseList(s).map((c) => c._id).filter((id) => mine.has(id)),
      faculty: s.faculty,
      sessions: s.sessions?.length ? s.sessions : fallback,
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
    if (form.courses.length === 0) return setError("Select at least one course");
    if (form.sessions.length === 0) return setError("Select at least one session");
    setSaving(true);
    setError("");
    const res = await (
      await fetch(editing ? `/api/students/${editing._id}` : "/api/students", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, semester: Number(form.semester) }),
      })
    ).json();
    setSaving(false);
    if (!res.success) return setError(res.error);
    setModal(false);
    load();
  }

  async function remove(s) {
    if (!confirm(`Delete ${s.name}? Their attendance records will also be deleted.`)) return;
    const res = await (await fetch(`/api/students/${s._id}`, { method: "DELETE" })).json();
    if (!res.success) return alert(res.error);
    load();
  }

  function openAccount(s) {
    setAcct(s);
    setAcctForm({ password: "", active: true });
    setAcctError("");
  }

  async function saveAccount(e) {
    e.preventDefault();
    setAcctSaving(true);
    setAcctError("");
    const res = await (
      await fetch(`/api/students/${acct._id}/account`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: acctForm.password, active: acctForm.active }),
      })
    ).json();
    setAcctSaving(false);
    if (!res.success) return setAcctError(res.error);
    setAcct(null);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Students"
        description="Register and manage student records."
        action={
          <div className="flex gap-2">
            <Link
              href="/students/import"
              className="inline-flex items-center gap-2 rounded-[10px] border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              <Upload size={16} /> Import
            </Link>
            <Button onClick={openAdd} disabled={courses.length === 0}>
              <Plus size={16} /> Add Student
            </Button>
          </div>
        }
      />

      {courses.length === 0 && (
        <div className="mb-4 p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm">
          No courses available yet. Ask an admin to add courses (or assign them to you) first.
        </div>
      )}

      <Card className="p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or LCID"
              className="w-full pl-9 pr-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>
          <Select value={fCourse} onChange={(e) => setFCourse(e.target.value)}>
            <option value="">All courses</option>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Select value={fSemester} onChange={(e) => setFSemester(e.target.value)}>
            <option value="">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </Select>
          <Select value={fFaculty} onChange={(e) => setFFaculty(e.target.value)}>
            <option value="">All faculties</option>
            {faculties.map((f) => <option key={f} value={f}>{f}</option>)}
          </Select>
          <Select value={fSession} onChange={(e) => setFSession(e.target.value)}>
            <option value="">All sessions</option>
            {sessions.map((s) => <option key={s._id} value={s.name}>{s.name}</option>)}
          </Select>
        </div>
      </Card>

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : students.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">No students found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 font-medium">Name</th>
                <th className="p-4 font-medium">LCID</th>
                <th className="p-4 font-medium">Courses</th>
                <th className="p-4 font-medium">Semester</th>
                <th className="p-4 font-medium">Sessions</th>
                <th className="p-4 font-medium">Faculty</th>
                <th className="p-4 font-medium">Portal</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map((s) => (
                <tr key={s._id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4 font-medium">{s.name}</td>
                  <td className="p-4">{s.lcid}</td>
                  <td className="p-4">{courseText(s)}</td>
                  <td className="p-4">{s.semester}</td>
                  <td className="p-4">{sessionText(s)}</td>
                  <td className="p-4">{s.faculty}</td>
                  <td className="p-4">
                    <Badge variant={s.portalActive ? "Present" : "default"}>
                      {s.portalActive ? "Active" : "No access"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setViewing(s)} title="View"><Eye size={14} /></Button>
                      {canAccounts && (
                        <Button variant="ghost" size="sm" onClick={() => openAccount(s)} title="Portal account"><KeyRound size={14} /></Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)} title="Edit"><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(s)} title="Delete"><Trash2 size={14} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {students.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-sm text-neutral-600">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}-{Math.min(safePage * PAGE_SIZE, students.length)} of {students.length}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
              Previous
            </Button>
            <span>Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Add / Edit */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Student" : "Add Student"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}
          <Input label="Student name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="LCID" required value={form.lcid} onChange={(e) => setForm({ ...form, lcid: e.target.value })} />
          <Input label="Phone number" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Select label="Semester" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </Select>

          <div>
            <p className="block text-sm font-medium mb-1.5">Courses</p>
            <div className="space-y-2 border border-neutral-200 rounded-lg p-3">
              {courses.map((c) => (
                <label key={c._id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.courses.includes(c._id)}
                    onChange={() => toggle("courses", c._id)}
                    className="accent-black"
                  />
                  {c.name}
                </label>
              ))}
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">A student can attend more than one course.</p>
          </div>

          <div>
            <p className="block text-sm font-medium mb-1.5">Sessions</p>
            <div className="space-y-2 border border-neutral-200 rounded-lg p-3">
              {sessions.length === 0 && <p className="text-sm text-neutral-500">No sessions set up. Add them in Settings &gt; Timetable.</p>}
              {sessions.map((s) => (
                <label key={s._id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sessions.includes(s.name)}
                    onChange={() => toggle("sessions", s.name)}
                    className="accent-black"
                  />
                  {s.name} <span className="text-neutral-400">({s.time})</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">
              The student appears in attendance and QR only for the sessions selected here, in every enrolled course.
            </p>
          </div>

          <Input label="Faculty" required value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} placeholder="e.g. Multimedia" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>

      {/* Details */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Student Details">
        {viewing && (
          <dl className="grid grid-cols-3 gap-y-3 text-sm">
            <dt className="text-neutral-500">Name</dt><dd className="col-span-2 font-medium">{viewing.name}</dd>
            <dt className="text-neutral-500">LCID</dt><dd className="col-span-2">{viewing.lcid}</dd>
            <dt className="text-neutral-500">Phone</dt><dd className="col-span-2">{viewing.phone}</dd>
            <dt className="text-neutral-500">Courses</dt><dd className="col-span-2">{courseText(viewing)}</dd>
            <dt className="text-neutral-500">Semester</dt><dd className="col-span-2">{viewing.semester}</dd>
            <dt className="text-neutral-500">Sessions</dt><dd className="col-span-2">{sessionText(viewing)}</dd>
            <dt className="text-neutral-500">Faculty</dt><dd className="col-span-2">{viewing.faculty}</dd>
            <dt className="text-neutral-500">Portal</dt><dd className="col-span-2">{viewing.portalActive ? "Active" : "No access"}</dd>
          </dl>
        )}
      </Modal>

      {/* Portal account */}
      <Modal open={!!acct} onClose={() => setAcct(null)} title="Student portal account">
        {acct && (
          <form onSubmit={saveAccount} className="space-y-4">
            {acctError && <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{acctError}</div>}

            <div className="p-3 rounded-lg bg-neutral-100 text-sm">
              <p className="font-medium">{acct.name}</p>
              <p className="text-neutral-600">
                Login ID: <b>{acct.lcid}</b> &nbsp;|&nbsp; Login page: <b>/student/login</b>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                {acct.portalActive ? "New password (leave blank to keep current)" : "Password (min 8 characters)"}
              </label>
              <div className="flex gap-2">
                <input
                  value={acctForm.password}
                  onChange={(e) => setAcctForm({ ...acctForm, password: e.target.value })}
                  minLength={acctForm.password ? 8 : undefined}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                  autoComplete="off"
                />
                <Button type="button" variant="secondary" onClick={() => setAcctForm({ ...acctForm, password: randomPassword() })} title="Generate password">
                  <Wand2 size={16} />
                </Button>
              </div>
              <p className="text-xs text-neutral-400 mt-1.5">
                The password is shown here only so you can give it to the student. It is stored encrypted and cannot be viewed again.
              </p>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={acctForm.active}
                onChange={(e) => setAcctForm({ ...acctForm, active: e.target.checked })}
                className="accent-black"
              />
              Portal access active (inactive students cannot log in)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setAcct(null)}>Cancel</Button>
              <Button type="submit" disabled={acctSaving}>{acctSaving ? "Saving..." : "Save account"}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}