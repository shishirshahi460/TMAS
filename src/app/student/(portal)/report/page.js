"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2, Percent, CheckCircle2, Clock, XCircle, Gauge } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";

export default function StudentReportPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [course, setCourse] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (course) p.set("course", course);
    try {
      const res = await (await fetch(`/api/student/report?${p}`)).json();
      if (res.success) {
        setData(res);
        setError("");
      } else setError(res.error || "Could not load report");
    } catch {
      setError("Could not load report");
    }
    setLoading(false);
  }, [from, to, course]);

  useEffect(() => {
    load();
  }, [load]);

  async function downloadPdf() {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Attendance Report", 14, 16);
    doc.setFontSize(10);
    doc.text(`${data.student.name} (${data.student.lcid})`, 14, 23);
    doc.text(`${data.student.course} | Semester ${data.student.semester}`, 14, 28);
    doc.text(`Period: ${from || "start"} to ${to || "today"}`, 14, 33);

    const s = data.summary;
    doc.text(
      `Overall: ${s.percent}%   Average of courses: ${data.averageOfCourses}%   Classes: ${s.total}   Attended: ${s.present + s.late}   Absent: ${s.absent}`,
      14,
      40
    );

    autoTable(doc, {
      startY: 46,
      head: [["Course", "Present", "Late", "Absent", "Total", "%"]],
      body: data.byCourse.map((c) => [c.name, c.present, c.late, c.absent, c.total, `${c.percent}%`]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [0, 0, 0] },
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head: [["Date", "Course", "Session", "Status"]],
      body: data.rows.map((r) => [r.date, r.course, r.session, r.status]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [0, 0, 0] },
    });

    doc.save(`attendance-${data.student.lcid}.pdf`);
  }

  return (
    <div>
      <PageHeader
        title="Report"
        description="Your attendance report. Filter by course and date, then download as PDF."
        action={
          <Button variant="secondary" onClick={downloadPdf} disabled={!data || loading}>
            <FileText size={16} /> Download PDF
          </Button>
        }
      />

      <Card className="mb-4">
        <CardBody className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">All courses</option>
            {(data?.courses || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <Button
            variant="secondary"
            onClick={() => {
              setFrom("");
              setTo("");
              setCourse("");
            }}
            disabled={!from && !to && !course}
          >
            Clear filters
          </Button>
        </CardBody>
      </Card>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      {!data ? (
        <div className="flex justify-center py-16 text-neutral-500"><Loader2 className="animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Overall attendance" value={`${data.summary.percent}%`} icon={Percent} hint={`${data.summary.total} classes`} />
            <StatCard label="Average of courses" value={`${data.averageOfCourses}%`} icon={Gauge} />
            <StatCard label="Present" value={data.summary.present} icon={CheckCircle2} />
            <StatCard label="Late" value={data.summary.late} icon={Clock} />
            <StatCard label="Absent" value={data.summary.absent} icon={XCircle} />
          </div>

          <Card className="mt-4">
            <CardHeader title="By course" />
            <CardBody className="overflow-x-auto">
              {data.byCourse.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-6">No records for these filters.</p>
              ) : (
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
                    {data.byCourse.map((c) => (
                      <tr key={c.name} className="border-b border-neutral-100 last:border-0">
                        <td className="py-2.5 font-medium">{c.name}</td>
                        <td className="py-2.5">{c.present}</td>
                        <td className="py-2.5">{c.late}</td>
                        <td className="py-2.5">{c.absent}</td>
                        <td className="py-2.5">{c.total}</td>
                        <td className="py-2.5 font-medium">{c.percent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>

          <Card className="mt-4">
            <CardHeader title="Records" />
            <CardBody className="overflow-x-auto">
              {loading ? (
                <div className="flex justify-center py-8 text-neutral-500"><Loader2 className="animate-spin" /></div>
              ) : data.rows.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-8">No records for these filters.</p>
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
                    {data.rows.map((r) => (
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
            Overall = all attended / all recorded classes. Average of courses = mean of each course %. Showing up to 1000 records.
          </p>
        </>
      )}
    </div>
  );
}