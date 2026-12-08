"use client";

import { useEffect, useState, useCallback, Fragment } from "react";
import { Loader2, ChevronDown, ChevronRight } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";

export default function HistoryPage() {
  const [courses, setCourses] = useState([]);
  const [course, setCourse] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openKey, setOpenKey] = useState(null);
  const [detail, setDetail] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetch("/api/courses").then((r) => r.json()).then((r) => r.success && setCourses(r.data));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (course) params.set("course", course);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await (await fetch(`/api/attendance/history?${params}`)).json();
    setLoading(false);
    if (!res.success) return setError(res.error);
    setRows(res.data);
    setOpenKey(null);
  }, [course, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(r) {
    const key = `${r.courseId}|${r.date}|${r.session}`;
    if (openKey === key) return setOpenKey(null);
    setOpenKey(key);
    setDetail([]);
    setDetailLoading(true);
    const params = new URLSearchParams({ course: r.courseId, date: r.date, session: r.session });
    const res = await (await fetch(`/api/attendance?${params}`)).json();
    setDetailLoading(false);
    if (res.success) setDetail(res.data);
  }

  return (
    <div>
      <PageHeader
        title="Attendance History"
        description="Class-wise attendance records. Click a row to see each student."
      />

      <Card className="p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">All courses</option>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <div>
            <label className="block text-sm font-medium mb-1.5">From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white" />
          </div>
        </div>
      </Card>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      <Card className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
        ) : rows.length === 0 ? (
          <p className="text-center text-sm text-neutral-500 py-16">No attendance records found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-4 w-8"></th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Session</th>
                <th className="p-4 font-medium">Course</th>
                <th className="p-4 font-medium">Present</th>
                <th className="p-4 font-medium">Late</th>
                <th className="p-4 font-medium">Absent</th>
                <th className="p-4 font-medium">%</th>
                <th className="p-4 font-medium">Recorded by</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const key = `${r.courseId}|${r.date}|${r.session}`;
                const open = openKey === key;
                return (
                  <Fragment key={key}>
                    <tr
                      onClick={() => toggle(r)}
                      className="border-b border-neutral-100 cursor-pointer hover:bg-neutral-50"
                    >
                      <td className="p-4">{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</td>
                      <td className="p-4 whitespace-nowrap">{r.date}</td>
                      <td className="p-4 whitespace-nowrap">{r.session}</td>
                      <td className="p-4">{r.course}</td>
                      <td className="p-4">{r.present}</td>
                      <td className="p-4">{r.late}</td>
                      <td className="p-4">{r.absent}</td>
                      <td className="p-4">{r.percent}%</td>
                      <td className="p-4">{r.recordedBy}</td>
                    </tr>
                    {open && (
                      <tr className="bg-neutral-50 border-b border-neutral-100">
                        <td></td>
                        <td colSpan={8} className="p-4">
                          {detailLoading ? (
                            <Loader2 size={16} className="animate-spin text-neutral-500" />
                          ) : (
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                              {detail.map((s) => (
                                <li key={s._id} className="flex items-center justify-between text-sm">
                                  <span>
                                    {s.name} <span className="text-xs text-neutral-400">{s.lcid}</span>
                                  </span>
                                  {s.status ? <Badge variant={s.status}>{s.status}</Badge> : <span className="text-xs text-neutral-400">Not marked</span>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <p className="text-xs text-neutral-400 mt-3">Showing the latest 200 class sessions. Use the filters to narrow down.</p>
    </div>
  );
}