"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import { Camera, CheckCircle2, Loader2, QrCode, XCircle } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

// Extracts q and t from a scanned link. Only our own /student/scan links are accepted.
function parseScan(text) {
  try {
    const url = new URL(text);
    if (url.origin !== window.location.origin || url.pathname !== "/student/scan") return null;
    const q = url.searchParams.get("q");
    const t = url.searchParams.get("t");
    return q && t ? { q, t } : null;
  } catch {
    return null;
  }
}

export default function StudentScanPage() {
  const [state, setState] = useState({ phase: "idle" });
  const [camError, setCamError] = useState("");
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const busy = useRef(false);
  const ran = useRef(false);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const submit = useCallback(
    async ({ q, t }) => {
      stopCamera();
      setState({ phase: "loading" });
      try {
        const res = await (
          await fetch("/api/student/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ q, t }),
          })
        ).json();
        window.history.replaceState(null, "", "/student/scan");
        if (res.success) setState({ phase: "done", ...res });
        else setState({ phase: "error", message: res.error });
      } catch {
        setState({ phase: "error", message: "Something went wrong. Please scan again." });
      }
    },
    [stopCamera]
  );

  // Opened from the phone camera link (?q=...&t=...)
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q");
    const t = sp.get("t");
    if (q && t) submit({ q, t });
  }, [submit]);

  useEffect(() => stopCamera, [stopCamera]);

  async function startCamera() {
    setCamError("");
    busy.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setState({ phase: "scanning" });

      // wait for the <video> element to render
      await new Promise((r) => setTimeout(r, 50));
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();

      const detector =
        "BarcodeDetector" in window ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const tick = async () => {
        if (!streamRef.current) return;
        if (!busy.current && video.readyState >= 2 && video.videoWidth) {
          let text = null;
          try {
            if (detector) {
              const codes = await detector.detect(video);
              text = codes[0]?.rawValue || null;
            } else {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              ctx.drawImage(video, 0, 0);
              const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
              text = jsQR(img.data, img.width, img.height)?.data || null;
            }
          } catch {}

          if (text) {
            const parsed = parseScan(text);
            if (parsed) {
              busy.current = true;
              submit(parsed);
              return;
            }
            setCamError("This is not an attendance QR code. Scan the code on the class screen.");
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setState({ phase: "idle" });
      setCamError(
        "Could not open the camera. Allow camera permission in your browser, or scan the QR with your phone's camera app."
      );
    }
  }

  function reset() {
    stopCamera();
    setCamError("");
    setState({ phase: "idle" });
  }

  return (
    <div>
      <PageHeader title="Scan QR" description="Mark your attendance for the class." />

      <Card className="max-w-md mx-auto">
        <CardBody className="text-center py-8">
          {state.phase === "idle" && (
            <>
              <QrCode className="mx-auto" size={48} />
              <p className="mt-4 text-sm font-medium">Scan the QR code on the class screen</p>
              <p className="mt-2 text-sm text-neutral-600">
                The code changes every 30 seconds, so scan it while it is showing.
              </p>
              {camError && (
                <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
                  {camError}
                </div>
              )}
              <Button className="mt-5" onClick={startCamera}>
                <Camera size={16} /> Open camera
              </Button>
            </>
          )}

          {state.phase === "scanning" && (
            <>
              <div className="relative overflow-hidden rounded-xl bg-black aspect-square">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-8 border-2 border-white/80 rounded-xl pointer-events-none" />
              </div>
              <canvas ref={canvasRef} className="hidden" />
              <p className="mt-3 text-sm text-neutral-600">Point the camera at the QR code.</p>
              {camError && <p className="mt-2 text-xs text-red-600">{camError}</p>}
              <Button variant="secondary" className="mt-4" onClick={reset}>
                Cancel
              </Button>
            </>
          )}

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
              <Link href="/student/attendance" className="inline-block mt-6 text-sm font-medium underline">
                View my attendance
              </Link>
            </>
          )}

          {state.phase === "error" && (
            <>
              <XCircle className="mx-auto text-red-600" size={48} />
              <p className="mt-4 text-sm font-medium text-red-700">{state.message}</p>
              <Button variant="secondary" className="mt-5" onClick={reset}>
                Try again
              </Button>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}