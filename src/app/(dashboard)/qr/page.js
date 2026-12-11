"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Loader2, QrCode, Square } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";

export default function QrAttendancePage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [course, setCourse] = useState("");
  const [sessionName, setSessionName] = useState("");

  const [qrId, setQrId] = useState(null);
  const [live, setLive] = useState(null);
  const [img, setImg] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const lastToken = useRef("");

  useEffect(() => {
    fetch("/api/courses")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setCourses(r.data);
          if (r.data.length) setCourse(r.data[0]._id);
        }
      });
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setSessions(r.data);
          if (r.data.length) setSessionName(r.data[0].name);
        }
      });
  }, []);

  async function start() {
    setError("");
    setStarting(true);
    try {
      const res = await (
        await fetch("/api/qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ course, session: sessionName }),
        })
      ).json();
      if (!res.success) return setError(res.error);
      lastToken.current = "";
      setImg("");
      setLive(null);
      setQrId(res.id);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  async function stop() {
    if (!qrId) return;
    await fetch(`/api/qr/${qrId}`, { method: "DELETE" });
    setQrId(null);
    setLive(null);
    setImg("");
  }

  const poll = useCallback(async () => {
    if (!qrId) return;
    try {
      const res = await (await fetch(`/api/qr/${qrId}`)).json();
      if (!res.success) return;
      setLive(res);
      if (!res.active) {
        setImg("");
        return;
      }
      setSecondsLeft(Math.ceil(res.nextInMs / 1000));
      if (res.token !== lastToken.current) {
        lastToken.current = res.token;
        const url = `${window.location.origin}/student/scan?q=${qrId}&t=${res.token}`;
        setImg(await QRCode.toDataURL(url, { width: 420, margin: 1 }));
      }
    } catch {}
  }, [qrId]);

  // Poll every 3 seconds while a QR session is running
  useEffect(() => {
    if (!qrId) return;
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [qrId, poll]);

  // Local countdown to the next code
  useEffect(() => {
    if (!qrId) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [qrId]);

  const ended = qrId && live && !live.active;

  return (
    <div>
      <PageHeader
        title="QR Attendance"
        description="Students scan the code with their phone camera. The code changes every 30 seconds."
      />

      {!qrId ? (
        <Card className="max-w-xl">
          <CardBody className="space-y-4">
            {courses.length === 0 ? (
              <p className="text-sm text-neutral-500">No courses available for you.</p>
            ) : (
              <>
                <Select label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </Select>
                <Select label="Session" value={sessionName} onChange={(e) => setSessionName(e.target.value)}>
                  {sessions.map((s) => (
                    <option key={s._id} value={s.name}>{s.name} ({s.time})</option>
                  ))}
                </Select>
                <p className="text-xs text-neutral-500">
                  Date is today. Students who scan within 15 minutes are marked Present, after that Late.
                </p>
                {error && (
                  <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
                    {error}
                  </div>
                )}
                <Button onClick={start} disabled={starting || !course || !sessionName} className="w-full">
                  {starting ? <Loader2 size={16} className="animate-spin" /> : <QrCode size={16} />}
                  Start QR attendance
                </Button>
              </>
            )}
          </CardBody>
        </Card>
      ) : (
        <Card className="max-w-xl mx-auto">
          <CardBody className="text-center">
            {live && (
              <p className="text-sm text-neutral-500 mb-3">
                {live.session} | {live.date}
              </p>
            )}

            {ended ? (
              <div className="py-16">
                <p className="font-semibold">QR attendance has ended</p>
              </div>
            ) : img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="Attendance QR code" className="mx-auto w-full max-w-sm" />
            ) : (
              <div className="py-24 flex justify-center text-neutral-500">
                <Loader2 className="animate-spin" />
              </div>
            )}

            {live && !ended && (
              <p className="text-xs text-neutral-400 mt-2">New code in {secondsLeft}s</p>
            )}

            {live && (
              <div className="mt-5">
                <p className="text-3xl font-semibold">
                  {live.scanned} <span className="text-neutral-400 text-xl">/ {live.total}</span>
                </p>
                <p className="text-sm text-neutral-500">students scanned</p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="danger" onClick={stop}>
                <Square size={14} /> {ended ? "Close" : "Stop QR"}
              </Button>
              <Link
                href="/attendance"
                className="inline-flex items-center rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100"
              >
                Open Attendance to edit
              </Link>
            </div>
            <p className="text-xs text-neutral-400 mt-4">
              After stopping, open Attendance for the same course, date and session to mark the
              remaining students Absent or to correct anyone.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}