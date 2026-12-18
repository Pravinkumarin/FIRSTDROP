"use client";

import { Minus, Plus, AlertTriangle, CheckCircle2, Building2 } from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import BloodBadge from "@/components/BloodBadge";
import LoadingState from "@/components/LoadingState";

export default function HospitalPage() {
  const { inventory, loading, updateInventoryUnit } = useBlood();

  const totalUnits = inventory.reduce((sum, i) => sum + i.units, 0);
  const lowCount = inventory.filter((i) => i.units < i.minThreshold).length;
  const expiringCount = inventory.reduce((sum, i) => sum + i.expiringSoon, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Hospital Desk & Stock
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-600">
            Live blood-unit inventory management for hospital blood banks. Adjust
            units in real time and spot low-stock groups before emergencies hit.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
          <Building2 className="h-3.5 w-3.5 text-red-700" />
          St. Martha&apos;s Blood Bank · Bengaluru
        </span>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Total units in bank</p>
          <p className="mt-1 tabular-nums text-2xl font-bold text-zinc-900">
            {totalUnits}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Below safety limit</p>
          <p className="mt-1 tabular-nums text-2xl font-bold text-red-700">
            {lowCount} groups
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">
            Expiring within 7 days
          </p>
          <p className="mt-1 tabular-nums text-2xl font-bold text-amber-700">
            {expiringCount} units
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading inventory..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {inventory.map((item) => {
            const isLow = item.units < item.minThreshold;
            const fillPct = Math.min(
              100,
              Math.round((item.units / Math.max(1, item.minThreshold * 2)) * 100)
            );

            return (
              <div
                key={item.bloodGroup}
                className={`rounded-xl border bg-white p-4 ${
                  isLow ? "border-red-300" : "border-zinc-200"
                }`}
              >
                <div className="flex items-start justify-between">
                  <BloodBadge group={item.bloodGroup} />
                  {isLow ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                      <AlertTriangle className="h-3 w-3" />
                      Low
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      OK
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="tabular-nums text-2xl font-bold text-zinc-900">
                      {item.units}
                    </span>
                    <span className="text-xs text-zinc-500">
                      min {item.minThreshold}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isLow ? "bg-red-700" : "bg-emerald-600"
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    {item.expiringSoon > 0
                      ? `${item.expiringSoon} expiring soon`
                      : "Fresh stock"}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={item.units <= 0}
                      onClick={() =>
                        updateInventoryUnit({
                          bloodGroup: item.bloodGroup,
                          units: item.units - 1,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                      aria-label={`Remove 1 unit of ${item.bloodGroup}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateInventoryUnit({
                          bloodGroup: item.bloodGroup,
                          units: item.units + 1,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                      aria-label={`Add 1 unit of ${item.bloodGroup}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Honest sustainability / business model */}
      <section
        id="model"
        className="rounded-2xl border border-zinc-200 bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-red-700" />
          <h2 className="text-lg font-semibold text-zinc-900">
            How FirstDrop stays free for donors & legal in India
          </h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-zinc-600">
          Blood is never bought or sold here. Paying donors cash is illegal and
          compromises blood safety. Instead, hospitals and organizations pay for
          the dispatch and tracking software that saves staff hours every day.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">
              Single Hospital
            </p>
            <p className="mt-1 tabular-nums text-lg font-bold text-zinc-900">
              ₹4,999<span className="text-xs font-normal text-zinc-500">/mo</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              Verified request desk, live 8-group stock alerts, and one-click
              eligible donor ranking.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-900 bg-zinc-900 p-4 text-white">
            <p className="text-sm font-semibold">Blood Bank Network</p>
            <p className="mt-1 tabular-nums text-lg font-bold">
              ₹14,999<span className="text-xs font-normal text-zinc-300">/mo</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              Multi-branch stock visibility, expiry warnings, WhatsApp forward
              cleanup, and response-time audit logs.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">
              College & CSR Drives
            </p>
            <p className="mt-1 tabular-nums text-lg font-bold text-zinc-900">
              Per drive
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              Slot scheduling (zero 2-hour waits), eligibility pre-checks, and
              verified participation summaries for campus & corporate drives.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
