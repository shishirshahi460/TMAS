"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Percent, CheckCircle2, XCircle, Clock, Gauge } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";

export default function StudentAttendancePage() {
  const [month, setMonth] = useState("");
  const [course, setCourse] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (month) p.set("month", month);
    if (course) p.set("course", course);
    try {
      const res = await (await fetch(`/api/student/attendance?${p}`)).json();
      if (res.success) {
        setData(res);
        setError("");
      } else setError(res.error || "Could not load attendance");
    } catch {
      setError("Could not load attendance");
    }
    setLoading(false);
  }, [month, course]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>;
  }
  if (!data) {
    return <div className="flex justify-center py-24 text-neutral-500"><Loader2 className="animate-spin" /></div>;
  }

  const { overall, averageOfCourses, byCourse, months, records } = data;

  return (
    <div>
      <PageHeader title="My Attendance" description="Attendance of every course, with the overall average." />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Overall attendance" value={`${overall.percent}%`} icon={Percent} hint={`${overall.total} classes, all courses`} />
        <StatCard label="Average of courses" value={`${averageOfCourses}%`} icon={Gauge} hint="Mean of course %" />
        <StatCard label="Present" value={overall.present} icon={CheckCircle2} />
        <StatCard label="Late" value={overall.late} icon={Clock} />
        <StatCard label="Absent" value={overall.absent} icon={XCircle} />
      </div>

      <Card className="mt-4">
        <CardHeader title="By course" />
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="pb-2 font-medium">Course</th>
                <th className="pb-2 font-medium">Present</th>
                <th className="pb-2 font-medium">Late</th>
                <th className="pb-2 font-medium">Absent</th>
                <th className="pb-2 font-medium">Total</th>
                <th className="pb-2 font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {byCourse.map((c) => (
                <tr key={c.courseId} className="border-b border-neutral-100 last:border-0">
                  <td className="py-2.5 font-medium">{c.name}</td>
                  <td className="py-2.5">{c.present}</td>
                  <td className="py-2.5">{c.late}</td>
                  <td className="py-2.5">{c.absent}</td>
                  <td className="py-2.5">{c.total}</td>
                  <td className="py-2.5 font-medium">{c.percent}%</td>
                </tr>
              ))}
              <tr className="border-t border-neutral-300 font-semibold">
                <td className="py-2.5">Overall</td>
                <td className="py-2.5">{overall.present}</td>
                <td className="py-2.5">{overall.late}</td>
                <td className="py-2.5">{overall.absent}</td>
                <td className="py-2.5">{overall.total}</td>
                <td className="py-2.5">{overall.percent}%</td>
              </tr>
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Monthly summary"
          action={
            <div className="w-48">
              <Select value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="">All courses</option>
                {byCourse.map((c) => <option key={c.courseId} value={c.courseId}>{c.name}</option>)}
              </Select>
            </div>
          }
        />
        <CardBody className="overflow-x-auto">
          {months.length === 0 ? (
            <p className="text-sm text-neutral-500 text-center py-8">No attendance recorded yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-neutral-500 border-b border-neutral-200">
                  <th className="pb-2 font-medium">Month</th>
                  <th className="pb-2 font-medium">Present</th>
                  <th className="pb-2 font-medium">Late</th>
                  <th className="pb-2 font-medium">Absent</th>
                  <th className="pb-2 font-medium">%</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.month} className="border-b border-neutral-100 last:border-0">
                    <td className="py-2.5 font-medium">{m.month}</td>
                    <td className="py-2.5">{m.present}</td>
                    <td className="py-2.5">{m.late}</td>
                    <td className="py-2.5">{m.absent}</td>
                    <td className="py-2.5">{m.percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Attendance history"
          action={
            <div className="w-40">
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="">Latest</option>
                {months.map((m) => <option key={m.month} value={m.month}>{m.month}</option>)}
              </Select>
            </div>
          }
        />
        <CardBody className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-8 text-neutral-500"><Loader2 className="animate-spin" /></div>
          ) : records.length === 0 ? (
            <p className="text-sm text-neutral-500 text-center py-8">No records.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-neutral-500 border-b border-neutral-200">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Course</th>
                  <th className="pb-2 font-medium">Session</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-2.5 whitespace-nowrap">{r.date}</td>
                    <td className="py-2.5">{r.course}</td>
                    <td className="py-2.5">{r.session}</td>
                    <td className="py-2.5"><Badge variant={r.status}>{r.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <p className="text-xs text-neutral-400 mt-4">
        Overall = all attended classes / all recorded classes. Average of courses = mean of each course %. Present and Late count as attended.
      </p>
    </div>
  );
}