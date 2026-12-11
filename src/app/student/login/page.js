"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";

export default function StudentLoginPage() {
  const router = useRouter();
  const [lcid, setLcid] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/student/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lcid, password }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      // Return to the scanned QR link if there is one (only paths inside /student)
      const next = new URLSearchParams(window.location.search).get("next");
      const safe = next && next.startsWith("/student/") && !next.startsWith("//");
      router.push(safe ? next : "/student/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-xl bg-black text-white flex items-center justify-center">
            <GraduationCap size={28} />
          </div>
          <h1 className="text-xl font-semibold mt-4">Student Portal</h1>
          <p className="text-sm text-neutral-500 mt-1">Texas Multimedia Attendance System</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
        >
          {error && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="lcid">
              Student ID (LCID)
            </label>
            <input
              id="lcid"
              required
              autoCapitalize="characters"
              value={lcid}
              onChange={(e) => setLcid(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
              placeholder="e.g. LC1001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
              placeholder="Your password"
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>

          <p className="text-xs text-neutral-400 text-center">
            Your account is created by the administration. Contact them if you cannot sign in.
          </p>
        </form>

        <p className="text-center text-sm text-neutral-500 mt-4">
          Teacher or admin?{" "}
          <Link href="/login" className="font-medium text-black underline">
            Staff login
          </Link>
        </p>
      </div>
    </main>
  );
}