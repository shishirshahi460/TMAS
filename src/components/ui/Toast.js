"use client";

import { useEffect } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

// toast = { type: "success" | "error", text: string } | null
export default function Toast({ toast, onClose, duration = 3500 }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const ok = toast.type === "success";
  const Icon = ok ? CheckCircle2 : XCircle;

  return (
    <div
      className="fixed z-[60] inset-x-4 sm:inset-x-auto sm:right-6 sm:w-96 top-20 lg:top-20"
      role="status"
      aria-live="polite"
    >
      <div
        className={cn(
          "flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg",
          ok ? "border-neutral-900" : "border-red-300"
        )}
      >
        <Icon size={20} className={cn("mt-0.5 shrink-0", ok ? "text-black" : "text-red-600")} />
        <p className="flex-1 text-sm font-medium text-neutral-900">{toast.text}</p>
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 rounded hover:bg-neutral-100 text-neutral-500"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}