"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Loader2, CheckCheck, CalendarX, QrCode } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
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
  const [loading, setLoading] = useState(false);
  const [savingIds, setSavingIds] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const busy = useRef(new Set());

  useEffect(() => {
    fetch("/api/courses")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setCourses(r.data);
          if (r.data.length > 0) setCourse(r.data[0]._id);
        }
      });
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setSessions(r.data);
          if (r.data.length > 0) setSessionName(r.data[0].name);
        }
      });
  }, []);

  const courseObj = courses.find((c) => c._id === course);
  const classDay = !date || !courseObj ? true : isClassDay(courseObj.scheduleDays, date);
  const sessionInfo = sessions.find((s) => s.name === sessionName);

  const fetchRows = useCallback(
    async (showSpinner) => {
      if (!course || !date || !sessionName) return;
      if (showSpinner) {
        setLoading(true);
        setMsg({ type: "", text: "" });
      }
      try {
        const params = new URLSearchParams({ course, date, session: sessionName });
        const res = await (await fetch(`/api/attendance?${params}`)).json();
        if (!res.success) {
          if (showSpinner) {
            setRows([]);
            setMsg({ type: "error", text: res.error });
          }
        } else {
          // Keep the boxes the teacher is saving right now; take everything else from the server
          setRows((old) =>
            res.data.map((r) => {
              const mine = old.find((o) => o._id === r._id);
              return busy.current.has(r._id) && mine ? mine : r;
            })
          );
        }
      } catch {}
      if (showSpinner) setLoading(false);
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
    const res = await (
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course, date, session: sessionName, ...payload }),
      })
    ).json();
    return res;
  }

  async function toggle(r) {
    if (!classDay || busy.current.has(r._id)) return;
    const present = !attended(r);
    busy.current.add(r._id);
    setSavingIds((s) => [...s, r._id]);
    setMsg({ type: "", text: "" });
    setRows((rs) =>
      rs.map((x) => (x._id === r._id ? { ...x, status: present ? "Present" : "Absent", source: "manual" } : x))
    );

    try {
      const res = await post({ student: r._id, present });
      if (!res.success) {
        setMsg({ type: "error", text: res.error });
      }
    } catch {
      setMsg({ type: "error", text: "Could not save. Please try again." });
    } finally {
      busy.current.delete(r._id);
      setSavingIds((s) => s.filter((x) => x !== r._id));
      fetchRows(false);
    }
  }

  async function markAll() {
    const todo = rows.filter((r) => !attended(r));
    if (todo.length === 0 || !classDay) return;
    setBulkSaving(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await post({ records: todo.map((r) => ({ student: r._id, status: "Present" })) });
      if (!res.success) setMsg({ type: "error", text: res.error });
    } catch {
      setMsg({ type: "error", text: "Could not save. Please try again." });
    } finally {
      setBulkSaving(false);
      fetchRows(false);
    }
  }

  const present = rows.filter(attended).length;
  const absent = rows.length - present;

  return (
    <div>
      <PageHeader
        title="Attendance"
        description="Tick a student to mark Present. Students who scan the QR code are ticked automatically."
      />

      {courses.length === 0 ? (
        <div className="p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm">
          No courses available. Ask an admin to assign a course to you.
        </div>
      ) : sessions.length === 0 ? (
        <div className="p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm">
          No class sessions set up yet. An admin can add them in Settings &gt; Timetable.
        </div>
      ) : (
        <>
          <Card className="p-4 mb-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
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
                {sessions.map((s) => (
                  <option key={s._id} value={s.name}>{s.name} ({s.time})</option>
                ))}
              </Select>
            </div>
            {courseObj && (
              <p className="text-xs text-neutral-500 mt-3">
                Class days: <b>{formatDays(courseObj.scheduleDays)}</b>
                {sessionInfo && <> &nbsp;|&nbsp; {sessionInfo.time}</>}
              </p>
            )}
          </Card>

          {!classDay && (
            <div className="mb-4 p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm flex items-start gap-2">
              <CalendarX size={16} className="mt-0.5 shrink-0" />
              <span>
                {courseObj?.name} has no class on {WEEKDAYS[weekdayOf(date)].long}. Class days:{" "}
                {formatDays(courseObj?.scheduleDays)}. Choose a class day to record attendance.
              </span>
            </div>
          )}

          {msg.text && (
            <div
              className={cn(
                "mb-4 p-3 rounded-lg border text-sm",
                msg.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-neutral-300 bg-neutral-100 text-neutral-800"
              )}
            >
              {msg.text}
            </div>
          )}

          <Card>
            {loading ? (
              <div className="flex justify-center py-16 text-neutral-500">
                <Loader2 className="animate-spin" />
              </div>
            ) : rows.length === 0 ? (
              <p className="text-center text-sm text-neutral-500 py-16">
                No students are registered for this course and session.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-neutral-200">
                  <p className="text-sm text-neutral-600">
                    Present: <b>{present}</b> &nbsp;|&nbsp; Absent: <b>{absent}</b>
                    &nbsp;|&nbsp; Total: <b>{rows.length}</b>
                  </p>
                  <Button variant="secondary" size="sm" onClick={markAll} disabled={!classDay || bulkSaving || present === rows.length}>
                    {bulkSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
                    Mark all present
                  </Button>
                </div>

                <ul>
                  {rows.map((r, i) => (
                    <li key={r._id} className="border-b border-neutral-100 last:border-0">
                      <label
                        className={cn(
                          "flex items-center justify-between gap-3 px-4 py-3",
                          classDay ? "cursor-pointer hover:bg-neutral-50" : "opacity-60 cursor-not-allowed"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={attended(r)}
                            disabled={!classDay}
                            onChange={() => toggle(r)}
                            className="w-5 h-5 accent-brand shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{i + 1}. {r.name}</p>
                            <p className="text-xs text-neutral-400">{r.lcid}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs shrink-0">
                          {savingIds.includes(r._id) && <Loader2 size={14} className="animate-spin text-neutral-400" />}
                          {r.source === "qr" && attended(r) && (
                            <span className="inline-flex items-center gap-1 text-neutral-500">
                              <QrCode size={12} /> QR{r.status === "Late" ? " (Late)" : ""}
                            </span>
                          )}
                          <span className={cn("font-medium", attended(r) ? "text-success" : "text-danger")}>
                            {attended(r) ? "Present" : "Absent"}
                          </span>
                        </div>
                      </label>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}