"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2, Save, CheckCheck, CalendarX } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { todayString } from "@/lib/date";
import { isClassDay, formatDays, WEEKDAYS, weekdayOf } from "@/lib/schedule";

const STATUSES = ["Present", "Late", "Absent"];

const statusStyle = {
  Present: "bg-black text-white border-black",
  Late: "bg-neutral-300 text-black border-neutral-300",
  Absent: "bg-white text-black border-black",
};

export default function AttendancePage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [course, setCourse] = useState("");
  const [date, setDate] = useState(todayString());
  const [sessionName, setSessionName] = useState("");

  const [rows, setRows] = useState([]);
  const [alreadyRecorded, setAlreadyRecorded] = useState(false);
  const [recordedBy, setRecordedBy] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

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

  const loadStudents = useCallback(async () => {
    if (!course || !date || !sessionName) return;
    setLoading(true);
    setMsg({ type: "", text: "" });
    const params = new URLSearchParams({ course, date, session: sessionName });
    const res = await (await fetch(`/api/attendance?${params}`)).json();
    setLoading(false);
    if (!res.success) {
      setRows([]);
      return setMsg({ type: "error", text: res.error });
    }
    setRows(res.data);
    setAlreadyRecorded(res.alreadyRecorded);
    setRecordedBy(res.recordedBy);
  }, [course, date, sessionName]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  function setStatus(id, status) {
    setRows((rs) => rs.map((r) => (r._id === id ? { ...r, status } : r)));
  }

  function markAll(status) {
    setRows((rs) => rs.map((r) => ({ ...r, status })));
  }

  const unmarked = rows.filter((r) => !r.status).length;
  const counts = {
    Present: rows.filter((r) => r.status === "Present").length,
    Late: rows.filter((r) => r.status === "Late").length,
    Absent: rows.filter((r) => r.status === "Absent").length,
  };

  async function save() {
    setSaving(true);
    setMsg({ type: "", text: "" });
    const res = await (
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course,
          date,
          session: sessionName,
          records: rows.map((r) => ({ student: r._id, status: r.status })),
        }),
      })
    ).json();
    setSaving(false);
    if (!res.success) return setMsg({ type: "error", text: res.error });
    setMsg({
      type: "success",
      text: alreadyRecorded ? "Attendance corrected successfully." : "Attendance saved successfully.",
    });
    loadStudents();
  }

  return (
    <div>
      <PageHeader
        title="Attendance"
        description="Record attendance for a class session."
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
                {sessionInfo && <> &nbsp;|&nbsp; Showing <b>{sessionInfo.shift}</b> shift students</>}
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

          {alreadyRecorded && (
            <div className="mb-4 p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-sm">
              Attendance for this session is already recorded
              {recordedBy ? ` by ${recordedBy}` : ""}. You can change any status below and save to correct it.
            </div>
          )}

          <Card>
            {loading ? (
              <div className="flex justify-center py-16 text-neutral-500">
                <Loader2 className="animate-spin" />
              </div>
            ) : rows.length === 0 ? (
              <p className="text-center text-sm text-neutral-500 py-16">
                No {sessionInfo?.shift} shift students registered in this course.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-neutral-200">
                  <p className="text-sm text-neutral-600">
                    Present: <b>{counts.Present}</b> &nbsp;|&nbsp; Late: <b>{counts.Late}</b> &nbsp;|&nbsp; Absent: <b>{counts.Absent}</b>
                    {unmarked > 0 && <span className="text-neutral-400"> &nbsp;|&nbsp; Not marked: {unmarked}</span>}
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => markAll("Present")}>
                    <CheckCheck size={14} /> Mark all present
                  </Button>
                </div>

                <ul>
                  {rows.map((r, i) => (
                    <li
                      key={r._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-neutral-100 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {i + 1}. {r.name}
                        </p>
                        <p className="text-xs text-neutral-400">{r.lcid}</p>
                      </div>
                      <div className="flex gap-2">
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setStatus(r._id, s)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                              r.status === s
                                ? statusStyle[s]
                                : "bg-white text-neutral-500 border-neutral-200 hover:bg-neutral-100"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-end gap-3 p-4 border-t border-neutral-200">
                  {unmarked > 0 && (
                    <span className="text-xs text-neutral-500">
                      Mark all {unmarked} remaining student(s) to save.
                    </span>
                  )}
                  <Button onClick={save} disabled={saving || unmarked > 0 || !classDay}>
                    <Save size={16} />
                    {saving ? "Saving..." : alreadyRecorded ? "Update attendance" : "Save attendance"}
                  </Button>
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}