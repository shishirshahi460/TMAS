"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Loader2, CalendarX, Search, QrCode } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { todayString } from "@/lib/date";
import { isClassDay, formatDays, WEEKDAYS, weekdayOf } from "@/lib/schedule";

export default function AttendancePage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [course, setCourse] = useState("");
  const [date, setDate] = useState(todayString());
  const [sessionName, setSessionName] = useState("");

  const [rows, setRows] = useState([]);
  const [editable, setEditable] = useState(true);
  const [editDays, setEditDays] = useState(3);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingIds, setSavingIds] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const busy = useRef(new Set());

  useEffect(() => {
    fetch("/api/courses").then((r) => r.json()).then((r) => {
      if (r.success) {
        setCourses(r.data);
        if (r.data.length > 0) setCourse(r.data[0]._id);
      }
    });
    fetch("/api/sessions").then((r) => r.json()).then((r) => {
      if (r.success) {
        setSessions(r.data);
        if (r.data.length > 0) setSessionName(r.data[0].name);
      }
    });
  }, []);

  const courseObj = courses.find((c) => c._id === course);
  const classDay = !date || !courseObj ? true : isClassDay(courseObj.scheduleDays, date);
  const canEdit = classDay && editable;

  const fetchRows = useCallback(
    async (spinner) => {
      if (!course || !date || !sessionName) return;
      if (spinner) {
        setLoading(true);
        setMsg("");
      }
      try {
        const params = new URLSearchParams({ course, date, session: sessionName });
        const res = await (await fetch(`/api/attendance?${params}`)).json();
        if (!res.success) {
          if (spinner) {
            setRows([]);
            setMsg(res.error);
          }
        } else {
          setEditable(res.editable);
          setEditDays(res.editDays);
          setRows((old) =>
            res.data.map((r) => {
              const mine = old.find((o) => o._id === r._id);
              return busy.current.has(r._id) && mine ? mine : r;
            })
          );
        }
      } catch {}
      if (spinner) setLoading(false);
    },
    [course, date, sessionName]
  );

  useEffect(() => {
    fetchRows(true);
  }, [fetchRows]);

  // QR scans appear without reloading
  useEffect(() => {
    const id = setInterval(() => fetchRows(false), 10_000);
    return () => clearInterval(id);
  }, [fetchRows]);

  const attended = (r) => r.status === "Present" || r.status === "Late";

  async function post(payload) {
    return (
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course, date, session: sessionName, ...payload }),
      })
    ).json();
  }

  async function toggle(r) {
    if (!canEdit || busy.current.has(r._id)) return;
    const present = !attended(r);
    busy.current.add(r._id);
    setSavingIds((s) => [...s, r._id]);
    setMsg("");
    setRows((rs) => rs.map((x) => (x._id === r._id ? { ...x, status: present ? "Present" : "Absent", source: "manual" } : x)));
    try {
      const res = await post({ student: r._id, present });
      if (!res.success) setMsg(res.error);
    } catch {
      setMsg("Could not save. Please try again.");
    } finally {
      busy.current.delete(r._id);
      setSavingIds((s) => s.filter((x) => x !== r._id));
      fetchRows(false);
    }
  }

  // Header checkbox: tick everyone, or untick everyone
  async function toggleAll() {
    if (!canEdit || rows.length === 0) return;
    const allOn = rows.every(attended);
    setBulkSaving(true);
    setMsg("");
    try {
      const res = await post({
        records: rows.map((r) => ({ student: r._id, status: allOn ? "Absent" : "Present" })),
      });
      if (!res.success) setMsg(res.error);
    } catch {
      setMsg("Could not save. Please try again.");
    } finally {
      setBulkSaving(false);
      fetchRows(false);
    }
  }

  const shown = rows.filter(
    (r) => !q || `${r.name} ${r.lcid}`.toLowerCase().includes(q.trim().toLowerCase())
  );
  const present = rows.filter(attended).length;
  const absent = rows.length - present;
  const allOn = rows.length > 0 && present === rows.length;

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-center text-2xl sm:text-3xl font-normal text-neutral-800 mt-2 mb-6">
        {courseObj?.name || "Attendance"}
        {sessionName ? ` - ${sessionName}` : ""}
      </h1>

      {courses.length === 0 ? (
        <div className="p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm">
          No courses available. Ask an admin to assign a course to you.
        </div>
      ) : (
        <>
          <Card className="p-4 mb-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
              <div>
                <label className="block text-sm font-medium mb-1.5">Date</label>
                <input
                  type="date"
                  value={date}
                  max={todayString()}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                />
              </div>
              <Select label="Session" value={sessionName} onChange={(e) => setSessionName(e.target.value)}>
                {sessions.map((s) => <option key={s._id} value={s.name}>{s.name} ({s.time})</option>)}
              </Select>
            </div>
            {courseObj && (
              <p className="text-xs text-neutral-500 mt-3">Class days: <b>{formatDays(courseObj.scheduleDays)}</b></p>
            )}
          </Card>

          {/* Search and counts */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
            <div className="relative w-full sm:w-64">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Student ID/Name"
                className="w-full pl-3 pr-9 py-2.5 border border-neutral-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
            <div className="flex gap-2 text-sm font-semibold">
              <span className="px-3 py-2 rounded-md bg-neutral-100 text-success">Present: {present}</span>
              <span className="px-3 py-2 rounded-md bg-neutral-100 text-danger">Absent: {absent}</span>
            </div>
          </div>

          {!classDay && (
            <div className="mb-4 p-3 rounded-lg bg-neutral-100 text-sm flex items-start gap-2">
              <CalendarX size={16} className="mt-0.5 shrink-0" />
              <span>
                {courseObj?.name} has no class on {WEEKDAYS[weekdayOf(date)].long}. Class days: {formatDays(courseObj?.scheduleDays)}.
              </span>
            </div>
          )}

          {classDay && !editable && (
            <div className="mb-4 px-4 py-4 rounded-lg bg-orange-50 text-orange-500 text-sm text-center">
              You can no longer edit this attendance. The editable time frame ({editDays} days) for this attendance has
              passed. Please contact the administration if you still wish to update the attendance.
            </div>
          )}

          {msg && (
            <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{msg}</div>
          )}

          <Card className="overflow-x-auto">
            {loading ? (
              <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
            ) : rows.length === 0 ? (
              <p className="text-center text-sm text-neutral-500 py-16">
                No students are registered for this course and session.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-neutral-200 font-semibold text-neutral-800">
                    <th className="p-4 w-16">S.N.</th>
                    <th className="p-4">Student ID/Username</th>
                    <th className="p-4">Full Name</th>
                    <th className="p-4 text-center">Overall</th>
                    <th className="p-4 text-right whitespace-nowrap">
                      Present{" "}
                      <input
                        type="checkbox"
                        checked={allOn}
                        disabled={!canEdit || bulkSaving}
                        onChange={toggleAll}
                        className="ml-1 w-4 h-4 align-middle accent-brand"
                        aria-label="Mark all present"
                      />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r, i) => (
                    <tr key={r._id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                      <td className="p-4">{i + 1}</td>
                      <td className="p-4">{r.lcid}</td>
                      <td className="p-4">{r.name}</td>
                      <td className="p-4 text-center">{r.overall}%</td>
                      <td className="p-4 text-right">
                        <span className="inline-flex items-center gap-2">
                          {savingIds.includes(r._id) && <Loader2 size={14} className="animate-spin text-neutral-400" />}
                          {r.source === "qr" && attended(r) && (
                            <span title="Marked by QR scan" className="text-neutral-400"><QrCode size={14} /></span>
                          )}
                          <input
                            type="checkbox"
                            checked={attended(r)}
                            disabled={!canEdit}
                            onChange={() => toggle(r)}
                            className="w-4 h-4 accent-brand"
                            aria-label={`Present: ${r.name}`}
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr><td colSpan={5} className="p-8 text-center text-neutral-500">No student matches your search.</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}