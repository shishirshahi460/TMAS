"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCog,
  BookOpen,
  UserCheck,
  UserX,
  Loader2,
  CalendarCheck,
  Percent,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export default function OverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
        else setError(res.error || "Failed to load dashboard");
      })
      .catch(() => setError("Failed to load dashboard"));
  }, []);

  if (error) {
    return (
      <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin mr-2" size={20} /> Loading dashboard...
      </div>
    );
  }

  const teacher = data.scope === "teacher";

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={
          teacher
            ? "Overview of your courses."
            : "Overview of the Multimedia Production Department."
        }
      />

      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${teacher ? "xl:grid-cols-4" : "xl:grid-cols-5"}`}>
        <StatCard label={teacher ? "My Students" : "Total Students"} value={data.totalStudents} icon={Users} />
        {!teacher && <StatCard label="Total Teachers" value={data.totalTeachers} icon={UserCog} />}
        <StatCard label={teacher ? "My Courses" : "Total Courses"} value={data.totalCourses} icon={BookOpen} />
        <StatCard label="Present Today" value={data.presentToday} icon={UserCheck} hint="Includes late" />
        <StatCard label="Absent Today" value={data.absentToday} icon={UserX} />
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mt-4">
        <StatCard label="Scheduled classes" value={data.attendance.classes} icon={CalendarCheck} hint="Classes already held" />
        <StatCard label="Present records" value={data.attendance.present} icon={UserCheck} hint="Includes late" />
        <StatCard label="Absent records" value={data.attendance.absent} icon={UserX} />
        <StatCard label="Attendance %" value={`${data.attendance.percent}%`} icon={Percent} hint="Attended / all student-classes" />
      </div>

      {teacher && (
        <Card className="mt-6">
          <CardHeader title="Today's classes" description="From the weekly routine." />
          <CardBody>
            {data.todayClasses.length === 0 ? (
              <p className="text-sm text-neutral-500 py-6 text-center">
                No scheduled class today for your courses.
              </p>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.todayClasses.map((c) => (
                  <li key={c._id} className="rounded-lg bg-neutral-100 p-3 text-sm flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{c.course}</p>
                      <p className="text-neutral-600">{c.session} | {c.time}</p>
                    </div>
                    <div className="flex flex-col gap-1 text-xs font-medium text-right">
                      <Link href="/attendance" className="underline">Attendance</Link>
                      <Link href="/qr" className="underline">QR</Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 mt-6">
        <Card className="xl:col-span-2">
          <CardHeader title="Students by Course" />
          <CardBody>
            {data.perCourse.length === 0 ? (
              <p className="text-sm text-neutral-500 py-10 text-center">No students yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.perCourse} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="students" fill="#2563EB" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Recent Attendance Records" />
          <CardBody className="overflow-x-auto">
            {data.recent.length === 0 ? (
              <p className="text-sm text-neutral-500 py-10 text-center">
                No attendance recorded yet.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-neutral-500 border-b border-neutral-200">
                    <th className="pb-2 font-medium">Student</th>
                    <th className="pb-2 font-medium">Course</th>
                    <th className="pb-2 font-medium">Date</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((r) => (
                    <tr key={r._id} className="border-b border-neutral-100 last:border-0">
                      <td className="py-2.5">
                        {r.student?.name}
                        <span className="block text-xs text-neutral-400">{r.student?.lcid}</span>
                      </td>
                      <td className="py-2.5">{r.course?.name}</td>
                      <td className="py-2.5 whitespace-nowrap">
                        {r.date}
                        <span className="block text-xs text-neutral-400">{r.session}</span>
                      </td>
                      <td className="py-2.5">
                        <Badge variant={r.status}>{r.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}