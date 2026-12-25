"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function StudentMaterialsPage() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/student/materials")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setList(res.data);
        else setError(res.error || "Could not load materials");
      })
      .catch(() => setError("Could not load materials"));
  }, []);

  if (error) {
    return <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>;
  }
  if (!list) {
    return <div className="flex justify-center py-24 text-neutral-500"><Loader2 className="animate-spin" /></div>;
  }

  const courses = [...new Set(list.map((m) => m.course))].sort();

  return (
    <div>
      <PageHeader title="Learning Materials" description="Files shared by your teachers." />

      {list.length === 0 ? (
        <Card><p className="text-center text-sm text-neutral-500 py-16">No materials yet.</p></Card>
      ) : (
        <div className="space-y-4">
          {courses.map((c) => (
            <Card key={c}>
              <CardHeader title={c} />
              <CardBody>
                <ul className="divide-y divide-neutral-100">
                  {list.filter((m) => m.course === c).map((m) => (
                    <li key={m._id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{m.title}</p>
                        <p className="text-xs text-neutral-400 truncate">
                          {m.fileName} | {kb(m.size)} | {new Date(m.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge>{m.category}</Badge>
                        <a href={`/api/student/materials/${m._id}/file`} title="Download"
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
                          <Download size={16} /> Download
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}