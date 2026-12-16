"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { Input, Select } from "@/components/ui/Field";

export default function LowAttendancePage() {
  const [courses, setCourses] = useState([]);
  const [course, setCourse] = useState("");
  const [threshold, setThreshold] = useState(75);
  const [min, setMin] = useState(3);
  const [rows, setRows] = useState([]);
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canNotify, setCanNotify] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    fetch("/api/courses").then((r) => r.json()).then((r) => r.success && setCourses(r.data));
    fetch("/api/auth/me").then((r) => r.json()).then((r) => setCanNotify(!!r.user?.can?.manage_notices));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ threshold, min });
    if (course) p.set("course", course);
    try {
      const res = await (await fetch(`/api/low-attendance?${p}`)).json();
      if (res.success) {
        setRows(res.data);
        setPicked([]);
        setError("");
      } else setError(res.error);
    } catch {
      setError("Could not load the list");
    }
    setLoading(false);
  }, [course, threshold, min]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const students = [...new Set(rows.map((r) => r.student))];
  const allPicked = students.length > 0 && picked.length === students.length;

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function notify() {
    if (!confirm(`Send a warning notice to ${picked.length} student(s)?`)) return;
    setSending(true);
    try {
      const res = await (
        await fetch("/api/low-attendance/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentIds: picked, threshold, min, course }),
        })
      ).json();
      if (!res.success) return setToast({ type: "error", text: res.error });
      setToast({ type: "success", text: `Warning sent to ${res.sent} student(s).` });
      setPicked([]);
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Low Attendance"
        description="Students below the limit in a course. Present and Late count as attended."
        action={
          canNotify && (
            <Button onClick={notify} disabled={picked.length === 0 || sending}>
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              Notify {picked.length || ""}
            </Button>
          )
        }
      />

      <Card className="mb-4">
        <CardBody className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">All courses</option>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Input label="Below (%)" type="number" min={1} max={100} value={threshold}
            onChange={(e) => setThreshold(e.target.value)} />
          <Input label="Minimum classes" type="number" min={1} max={100} value={min}
            onChange={(e) => setMin(e.target.value)} />
        </CardBody>
      </Card>

      {error && <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : rows.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">No student is below {threshold}%.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                {canNotify && (
                  <th className="p-4 w-8">
                    <input type="checkbox" className="accent-black" checked={allPicked}
                      onChange={() => setPicked(allPicked ? [] : students)} />
                  </th>
                )}
                <th className="p-4 font-medium">Student</th>
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Attended</th>
                <th className="p-4 font-medium">Absent</th>
                <th className="p-4 font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.student}|${r.course}`} className="border-b border-neutral-100 last:border-0">
                  {canNotify && (
                    <td className="p-4">
                      <input type="checkbox" className="accent-black" checked={picked.includes(r.student)}
                        onChange={() => toggle(r.student)} />
                    </td>
                  )}
                  <td className="p-4 font-medium">
                    {r.name} <span className="text-xs text-neutral-400">{r.lcid}</span>
                  </td>
                  <td className="p-4">{r.courseName}</td>
                  <td className="p-4">{r.present + r.late} / {r.total}</td>
                  <td className="p-4">{r.absent}</td>
                  <td className="p-4 font-semibold">{r.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}