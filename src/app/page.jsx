"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Plus,
  MessageSquareText,
  ShieldCheck,
  Users,
  Activity,
  Droplets,
} from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import { getEligibilityInfo } from "@/lib/blood";
import RequestCard from "@/components/RequestCard";
import RequestFormModal from "@/components/RequestFormModal";
import BloodBadge from "@/components/BloodBadge";
import LoadingState from "@/components/LoadingState";
import EmptyState from "@/components/EmptyState";

export default function OverviewPage() {
  const {
    requests,
    donors,
    inventory,
    loading,
    error,
    cityFilter,
    createRequest,
    refreshAll,
  } = useBlood();

  const [modalOpen, setModalOpen] = useState(false);

  const cityRequests = useMemo(() => {
    if (cityFilter === "All") return requests;
    return requests.filter((r) => r.city === cityFilter);
  }, [requests, cityFilter]);

  const activeRequests = useMemo(
    () =>
      cityRequests
        .filter((r) => r.status === "Open" || r.status === "Matched")
        .sort((a, b) => {
          const rank = { Critical: 0, Urgent: 1, Standard: 2 };
          return (rank[a.urgency] ?? 3) - (rank[b.urgency] ?? 3);
        }),
    [cityRequests]
  );

  const cityDonors = useMemo(() => {
    if (cityFilter === "All") return donors;
    return donors.filter((d) => d.city === cityFilter);
  }, [donors, cityFilter]);

  const eligibleNowCount = useMemo(
    () =>
      cityDonors.filter(
        (d) => d.available && getEligibilityInfo(d).eligible
      ).length,
    [cityDonors]
  );

  const lowStockGroups = useMemo(
    () => inventory.filter((item) => item.units < item.minThreshold),
    [inventory]
  );

  const totalUnitsOpen = activeRequests.reduce(
    (sum, r) => sum + Math.max(0, r.unitsNeeded - r.unitsFulfilled),
    0
  );

  const criticalOpenCount = activeRequests.filter(
    (r) => r.urgency === "Critical" && r.status === "Open"
  ).length;

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified · Voluntary only · Zero spam
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              Stop losing minutes to chaotic WhatsApp blood forwards.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base">
              FirstDrop turns messy emergency forwards into verified hospital
              requests and ranks only eligible, compatible donors nearby — so
              hospitals stop making 50 panic calls at 2 AM.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/parse"
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
            >
              <MessageSquareText className="h-4 w-4" />
              Clean a forward
            </Link>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800"
            >
              <Plus className="h-4 w-4" />
              Post request
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={refreshAll}
            className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Key metrics */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Active Requests</span>
            <Activity className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-zinc-900">
            {activeRequests.length}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {criticalOpenCount} critical right now
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Units Pending</span>
            <Droplets className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-zinc-900">
            {totalUnitsOpen}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {cityFilter === "All" ? "Across all cities" : `In ${cityFilter}`}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Eligible Donors</span>
            <Users className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-zinc-900">
            {eligibleNowCount}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            Cooldown done & available
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Low Stock Groups</span>
            <AlertCircle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-zinc-900">
            {lowStockGroups.length}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            Below hospital threshold
          </p>
        </div>
      </section>

      {/* Main split */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                Active emergency requests
              </h2>
              <p className="text-xs text-zinc-500">
                Click any request to run compatible donor matching and generate
                a verified outreach alert.
              </p>
            </div>
            <Link
              href="/requests"
              className="inline-flex items-center gap-1 text-sm font-medium text-red-700 hover:text-red-800"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : activeRequests.length === 0 ? (
            <EmptyState
              title="No active requests in this view"
              description={
                cityFilter !== "All"
                  ? `No open requests in ${cityFilter} right now.`
                  : "All current requests are fulfilled."
              }
              action={
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Post first request
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {activeRequests.slice(0, 4).map((req) => (
                <RequestCard key={req.id} request={req} />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          {/* Low Stock Panel */}
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                Hospital stock watch
              </h2>
              <Link
                href="/hospital"
                className="text-xs font-medium text-red-700 hover:underline"
              >
                Manage
              </Link>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Blood groups currently below minimum safety threshold.
            </p>

            <div className="mt-4 space-y-2.5">
              {lowStockGroups.length === 0 ? (
                <p className="text-xs text-emerald-700">
                  All blood groups are above threshold.
                </p>
              ) : (
                lowStockGroups.map((item) => (
                  <div
                    key={item.bloodGroup}
                    className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <BloodBadge group={item.bloodGroup} size="sm" />
                      <span className="text-xs text-zinc-600">
                        Min {item.minThreshold} units
                      </span>
                    </div>
                    <span className="tabular-nums text-xs font-bold text-red-700">
                      {item.units} left
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Why voluntary model */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-900 p-5 text-white">
            <h2 className="text-sm font-semibold">
              Why donors are never paid cash
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              Paid blood donation is illegal in India under the Supreme Court
              ruling (<em>Common Cause v. Union of India</em>) and WHO safety
              standards. FirstDrop sustains itself by charging hospitals for
              coordination software, inventory tracking, and corporate blood
              drives — never for blood itself.
            </p>
            <Link
              href="/hospital#model"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white underline-offset-2 hover:underline"
            >
              See hospital model
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      <RequestFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={createRequest}
      />
    </div>
  );
}
