"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, Percent, Loader2, XCircle, Gauge } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import LowAttendanceBanner from "@/components/student/LowAttendanceBanner";

export default function StudentOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/student/dashboard")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res);
        else setError(res.error || "Could not load dashboard");
      })
      .catch(() => setError("Could not load dashboard"));
  }, []);

  if (error) {
    return <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>;
  }
  if (!data) {
    return <div className="flex justify-center py-24 text-neutral-500"><Loader2 className="animate-spin" /></div>;
  }

  const { student, stats, byCourse, recent } = data;

  return (
    <div>
      <PageHeader title="Dashboard" description="Your attendance and course information at a glance." />
      <LowAttendanceBanner byCourse={byCourse} />

      <Card className="mb-4">
        <CardBody className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={student.name} photo={student.photo} size={72} />
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold">{student.name}</p>
            <p className="text-sm text-neutral-500">{student.lcid}</p>
            <dl className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-neutral-400">Courses</dt>
                <dd className="font-medium">{student.courseName || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-400">Semester</dt>
                <dd className="font-medium">{student.semester}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-400">Faculty</dt>
                <dd className="font-medium">{student.faculty}</dd>
              </div>
            </dl>
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Enrolled courses" value={stats.enrolledCourses} icon={BookOpen} />
        <StatCard label="Overall attendance" value={`${stats.percent}%`} icon={Percent} hint={stats.total ? `${stats.total} classes recorded` : "No classes yet"} />
        <StatCard label="Average of courses" value={`${stats.averageOfCourses}%`} icon={Gauge} />
        <StatCard label="Attended" value={stats.present + stats.late} icon={CheckCircle2} hint={`${stats.late} late`} />
        <StatCard label="Absent" value={stats.absent} icon={XCircle} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Attendance by course" />
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="pb-2 font-medium">Course</th>
                <th className="pb-2 font-medium">Attended</th>
                <th className="pb-2 font-medium">Absent</th>
                <th className="pb-2 font-medium">Total</th>
                <th className="pb-2 font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {byCourse.map((c) => (
                <tr key={c.courseId} className="border-b border-neutral-100 last:border-0">
                  <td className="py-2.5 font-medium">{c.name}</td>
                  <td className="py-2.5">{c.present + c.late}</td>
                  <td className="py-2.5">{c.absent}</td>
                  <td className="py-2.5">{c.total}</td>
                  <td className="py-2.5 font-medium">{c.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Recent attendance"
          action={<Link href="/student/attendance" className="text-sm font-medium underline">View all</Link>}
        />
        <CardBody className="overflow-x-auto">
          {recent.length === 0 ? (
            <p className="text-sm text-neutral-500 text-center py-8">No attendance recorded yet.</p>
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
                {recent.map((r) => (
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

      <p className="text-xs text-neutral-400 mt-4 flex items-center gap-1">
        <Clock size={12} /> Present and Late count as attended.
      </p>
    </div>
  );
}