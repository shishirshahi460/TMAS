"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Percent, CheckCircle2, XCircle, Clock } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";

export default function StudentAttendancePage() {
  const [month, setMonth] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const qs = month ? `?month=${month}` : "";
    try {
      const res = await (await fetch(`/api/student/attendance${qs}`)).json();
      if (res.success) {
        setData(res);
        setError("");
      } else setError(res.error || "Could not load attendance");
    } catch {
      setError("Could not load attendance");
    }
    setLoading(false);
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  const { overall, months, records } = data;

  return (
    <div>
      <PageHeader
        title="My Attendance"
        description="Your attendance history and monthly summary."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Attendance" value={`${overall.percent}%`} icon={Percent} hint={`${overall.total} classes`} />
        <StatCard label="Present" value={overall.present} icon={CheckCircle2} />
        <StatCard label="Late" value={overall.late} icon={Clock} />
        <StatCard label="Absent" value={overall.absent} icon={XCircle} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Monthly summary" />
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
                {months.map((m) => (
                  <option key={m.month} value={m.month}>{m.month}</option>
                ))}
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
                  <th className="pb-2 font-medium">Session</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-2.5 whitespace-nowrap">{r.date}</td>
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
        Attendance % counts Present and Late as attended. Showing up to 200 latest records.
      </p>
    </div>
  );
}