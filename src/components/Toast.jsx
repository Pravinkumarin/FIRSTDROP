"use client";

import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { useBlood } from "@/context/BloodContext";

export default function Toast() {
  const { toast, setToast } = useBlood();
  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-slide-up fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
        isError
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-zinc-800 bg-zinc-900 text-white"
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      )}
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={() => setToast(null)}
        className="ml-1 opacity-70 hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
