"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, FileText, Loader2, BarChart3 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "student", label: "Individual Student" },
  { id: "course", label: "Course-wise" },
  { id: "date", label: "Date-wise" },
  { id: "monthly", label: "Monthly Summary" },
];

function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function ReportsPage() {
  const [courses, setCourses] = useState([]);
  const [type, setType] = useState("course");
  const [f, setF] = useState({ course: "", lcid: "", from: "", to: "", month: thisMonth() });

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/courses")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setCourses(r.data);
          if (r.data.length > 0) setF((x) => ({ ...x, course: r.data[0]._id }));
        }
      });
  }, []);

  function changeType(id) {
    setType(id);
    setReport(null);
    setError("");
  }

  function queryString() {
    const p = new URLSearchParams({ type });
    if (type === "student") {
      p.set("lcid", f.lcid);
      if (f.from) p.set("from", f.from);
      if (f.to) p.set("to", f.to);
    }
    if (type === "course") {
      p.set("course", f.course);
      if (f.from) p.set("from", f.from);
      if (f.to) p.set("to", f.to);
    }
    if (type === "date") {
      p.set("from", f.from);
      if (f.to) p.set("to", f.to);
      if (f.course) p.set("course", f.course);
    }
    if (type === "monthly") {
      p.set("course", f.course);
      p.set("month", f.month);
    }
    return p.toString();
  }

  async function generate(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setReport(null);
    const res = await (await fetch(`/api/reports?${queryString()}`)).json();
    setLoading(false);
    if (!res.success) return setError(res.error);
    setReport(res.data);
  }

  function downloadExcel() {
    window.location.href = `/api/reports/excel?${queryString()}`;
  }

  async function downloadPdf() {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF({
      orientation: report.columns.length > 6 ? "landscape" : "portrait",
    });

    doc.setFontSize(16);
    doc.text(report.title, 14, 16);
    doc.setFontSize(10);
    doc.text(report.subtitle, 14, 23);

    let y = 31;
    for (const s of report.summary) {
      doc.text(`${s.label}: ${s.value}`, 14, y);
      y += 5;
    }

    autoTable(doc, {
      startY: y + 3,
      head: [report.columns.map((c) => c.header)],
      body: report.rows.map((r) => report.columns.map((c) => String(r[c.key] ?? ""))),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [0, 0, 0] },
    });

    doc.save(`${report.filename}.pdf`);
  }

  const courseRequired = type === "course" || type === "monthly";

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Generate attendance reports and download them as Excel or PDF."
      />

      <div className="flex flex-wrap gap-2 mb-4">
        {TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => changeType(t.id)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
              type === t.id
                ? "bg-black text-white border-black"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="mb-4">
        <CardBody>
          <form onSubmit={generate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            {type === "student" && (
              <Input label="Student LCID" required value={f.lcid}
                onChange={(e) => setF({ ...f, lcid: e.target.value })} placeholder="e.g. LC1001" />
            )}

            {(courseRequired || type === "date") && (
              <Select label={type === "date" ? "Course (optional)" : "Course"} value={f.course}
                onChange={(e) => setF({ ...f, course: e.target.value })}>
                {type === "date" && <option value="">All courses</option>}
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
            )}

            {type === "monthly" ? (
              <Input label="Month" type="month" required value={f.month}
                onChange={(e) => setF({ ...f, month: e.target.value })} />
            ) : (
              <>
                <Input label={type === "date" ? "From date" : "From (optional)"} type="date"
                  required={type === "date"} value={f.from}
                  onChange={(e) => setF({ ...f, from: e.target.value })} />
                <Input label="To (optional)" type="date" value={f.to}
                  onChange={(e) => setF({ ...f, to: e.target.value })} />
              </>
            )}

            <Button type="submit" disabled={loading || (courseRequired && !f.course)}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <BarChart3 size={16} />}
              Generate
            </Button>
          </form>
        </CardBody>
      </Card>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      {report && (
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 p-5 border-b border-neutral-200">
            <div>
              <h2 className="font-semibold">{report.title}</h2>
              <p className="text-sm text-neutral-500 mt-0.5">{report.subtitle}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={downloadExcel}>
                <FileSpreadsheet size={14} /> Excel
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadPdf}>
                <FileText size={14} /> PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 border-b border-neutral-200">
            {report.summary.map((s) => (
              <div key={s.label}>
                <p className="text-xs text-neutral-500">{s.label}</p>
                <p className="text-lg font-semibold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            {report.rows.length === 0 ? (
              <p className="text-center text-sm text-neutral-500 py-12">No records for these filters.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-neutral-500 border-b border-neutral-200">
                    {report.columns.map((c) => (
                      <th key={c.key} className="p-4 font-medium whitespace-nowrap">{c.header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((r, i) => (
                    <tr key={i} className="border-b border-neutral-100 last:border-0">
                      {report.columns.map((c) => (
                        <td key={c.key} className="p-4 whitespace-nowrap">
                          {c.key === "status" ? (
                            <Badge variant={r.status}>{r.status}</Badge>
                          ) : c.key === "percent" ? (
                            `${r[c.key]}%`
                          ) : (
                            r[c.key]
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}