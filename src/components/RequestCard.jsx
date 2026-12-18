import Link from "next/link";
import { MapPin, Clock, ShieldCheck, AlertTriangle, ArrowRight } from "lucide-react";
import BloodBadge from "./BloodBadge";
import { urgencyBadgeStyle, statusBadgeStyle } from "@/lib/blood";

export default function RequestCard({ request }) {
  const {
    id,
    patientName,
    bloodGroup,
    unitsNeeded,
    unitsFulfilled,
    hospitalName,
    city,
    urgency,
    status,
    verified,
    neededBy,
  } = request;

  const progress = Math.min(100, Math.round((unitsFulfilled / Math.max(1, unitsNeeded)) * 100));

  return (
    <Link
      href={`/requests/${id}`}
      className="group block rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:border-zinc-400 hover:shadow-sm sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <BloodBadge group={bloodGroup} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-base font-semibold text-zinc-900 group-hover:text-red-700">
                {patientName}
              </h3>
              <span className="font-mono text-xs text-zinc-400">{id}</span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-zinc-600">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">
                {hospitalName} · {city}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${urgencyBadgeStyle(
              urgency
            )}`}
          >
            {urgency}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusBadgeStyle(
              status
            )}`}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-zinc-400" />
            {neededBy}
          </span>
          {verified ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Hospital verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Awaiting verification
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="tabular-nums font-semibold text-zinc-900">
              {unitsFulfilled}/{unitsNeeded} units
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100">
              <div
                className={`h-full rounded-full transition-all ${
                  status === "Fulfilled" ? "bg-emerald-600" : "bg-red-700"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-900" />
        </div>
      </div>
    </Link>
  );
}
