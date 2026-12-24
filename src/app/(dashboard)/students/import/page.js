"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";

export default function ImportStudentsPage() {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  async function send(mode) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      const res = await (await fetch("/api/students/import", { method: "POST", body: fd })).json();
      if (!res.success) {
        setError(res.error);
        if (mode === "preview") setResult(null);
        return;
      }
      setResult(res);
      if (mode === "import") {
        setToast({
          type: "success",
          text: `Imported ${res.imported} student(s)${res.skipped ? `, skipped ${res.skipped}` : ""}.`,
        });
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function pick(e) {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setResult(null);
    setError("");
  }

  const done = result?.mode === "import";

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />
      <PageHeader
        title="Import Students"
        description="Add many students at once from an Excel or CSV file."
        action={
          <Link
            href="/students"
            className="inline-flex items-center gap-2 rounded-[10px] border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ArrowLeft size={16} /> Students
          </Link>
        }
      />

      <Card className="mb-4">
        <CardBody className="space-y-4">
          <ol className="text-sm text-neutral-600 list-decimal pl-5 space-y-1">
            <li>Download the template and fill in one student per row.</li>
            <li>Upload the file and click <b>Check file</b>. Nothing is saved yet.</li>
            <li>Fix any rows marked with a problem, or import only the valid rows.</li>
          </ol>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/api/students/import/template"
              className="inline-flex items-center gap-2 rounded-[10px] border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              <Download size={16} /> Download template
            </a>

            <input ref={fileRef} type="file" accept=".xlsx,.csv" onChange={pick} className="hidden" />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <FileSpreadsheet size={16} /> {file ? "Change file" : "Choose file"}
            </Button>
            {file && <span className="text-sm text-neutral-600">{file.name}</span>}

            <Button onClick={() => send("preview")} disabled={!file || busy}>
              {busy && !done ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Check file
            </Button>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
          )}
        </CardBody>
      </Card>

      {result && (
        <Card className="overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-neutral-200">
            <p className="text-sm text-neutral-700">
              {done ? (
                <>Imported <b className="text-success">{result.imported}</b> | Skipped <b className="text-danger">{result.skipped}</b></>
              ) : (
                <>Rows: <b>{result.total}</b> | Valid: <b className="text-success">{result.valid}</b> | With problems: <b className="text-danger">{result.total - result.valid}</b></>
              )}
            </p>
            {!done && (
              <Button onClick={() => send("import")} disabled={busy || result.valid === 0}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Import {result.valid} valid student(s)
              </Button>
            )}
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500 border-b border-neutral-200">
                <th className="p-3 font-medium">Row</th>
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">LCID</th>
                <th className="p-3 font-medium">Courses</th>
                <th className="p-3 font-medium">Sessions</th>
                <th className="p-3 font-medium">Result</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.row} className="border-b border-neutral-100 last:border-0 align-top">
                  <td className="p-3">{r.row}</td>
                  <td className="p-3 font-medium">{r.name}</td>
                  <td className="p-3">{r.lcid}</td>
                  <td className="p-3">{r.courses.join(", ")}</td>
                  <td className="p-3">{r.sessions.join(", ")}</td>
                  <td className="p-3">
                    {r.errors.length === 0 ? (
                      <span className="text-success font-medium">{done ? "Imported" : "OK"}</span>
                    ) : (
                      <ul className="text-danger">
                        {r.errors.map((e) => <li key={e}>{e}</li>)}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}