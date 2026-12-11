"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, QrCode, XCircle } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export default function StudentScanPage() {
  const [state, setState] = useState({ phase: "loading" });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q");
    const t = sp.get("t");

    if (!q || !t) {
      setState({ phase: "help" });
      return;
    }

    fetch("/api/student/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, t }),
    })
      .then((r) => r.json())
      .then((res) => {
        // Remove the token from the address bar
        window.history.replaceState(null, "", "/student/scan");
        if (res.success) setState({ phase: "done", ...res });
        else setState({ phase: "error", message: res.error });
      })
      .catch(() =>
        setState({ phase: "error", message: "Something went wrong. Please scan again." })
      );
  }, []);

  return (
    <div>
      <PageHeader title="Scan QR" description="Mark your attendance for the class." />

      <Card className="max-w-md mx-auto">
        <CardBody className="text-center py-10">
          {state.phase === "loading" && (
            <>
              <Loader2 className="animate-spin mx-auto text-neutral-500" size={36} />
              <p className="mt-4 text-sm text-neutral-600">Recording your attendance...</p>
            </>
          )}

          {state.phase === "done" && (
            <>
              <CheckCircle2 className="mx-auto" size={48} />
              <p className="mt-4 text-lg font-semibold">
                {state.already ? "Already recorded" : "Attendance recorded"}
              </p>
              <div className="mt-3 flex justify-center">
                <Badge variant={state.status}>{state.status}</Badge>
              </div>
              <p className="mt-3 text-sm text-neutral-500">
                {state.session} | {state.date}
              </p>
              <Link
                href="/student/attendance"
                className="inline-block mt-6 text-sm font-medium underline"
              >
                View my attendance
              </Link>
            </>
          )}

          {state.phase === "error" && (
            <>
              <XCircle className="mx-auto text-red-600" size={48} />
              <p className="mt-4 text-sm font-medium text-red-700">{state.message}</p>
              <p className="mt-3 text-xs text-neutral-400">
                Scan the QR code that is showing on the screen again.
              </p>
            </>
          )}

          {state.phase === "help" && (
            <>
              <QrCode className="mx-auto" size={48} />
              <p className="mt-4 text-sm font-medium">How to mark attendance</p>
              <p className="mt-2 text-sm text-neutral-600">
                Open your phone camera and scan the QR code your teacher is showing in class. Sign in
                if asked, and your attendance is recorded automatically.
              </p>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}