"use client";

import { useState, useMemo } from "react";
import { Plus, Search } from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import { BLOOD_GROUPS, CITIES } from "@/lib/blood";
import RequestCard from "@/components/RequestCard";
import RequestFormModal from "@/components/RequestFormModal";
import LoadingState from "@/components/LoadingState";
import EmptyState from "@/components/EmptyState";

const STATUS_TABS = ["All", "Open", "Matched", "Fulfilled", "Closed"];

export default function RequestsPage() {
  const {
    requests,
    loading,
    error,
    cityFilter,
    setCityFilter,
    createRequest,
  } = useBlood();

  const [statusTab, setStatusTab] = useState("All");
  const [groupFilter, setGroupFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (cityFilter !== "All" && r.city !== cityFilter) return false;
      if (statusTab !== "All" && r.status !== statusTab) return false;
      if (groupFilter !== "All" && r.bloodGroup !== groupFilter) return false;
      if (q) {
        const hay = `${r.id} ${r.patientName} ${r.hospitalName} ${r.city} ${r.bloodGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, cityFilter, statusTab, groupFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Emergency Requests
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Track open, matched, and fulfilled blood requests with hospital
            verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
        >
          <Plus className="h-4 w-4" />
          New request
        </button>
      </div>

      {/* Filters bar */}
      <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab === "All"
                ? requests.length
                : requests.filter((r) => r.status === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusTab === tab
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {tab}
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, hospital, ID..."
              className="w-full rounded-lg border border-zinc-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-zinc-900"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            aria-label="Filter by blood group"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
          >
            <option value="All">All blood groups</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
          >
            <option value="All">All cities</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No requests match your filters"
          description="Try clearing the search query or selecting all cities."
          action={
            <button
              type="button"
              onClick={() => {
                setStatusTab("All");
                setGroupFilter("All");
                setCityFilter("All");
                setSearch("");
              }}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <RequestCard key={req.id} request={req} />
          ))}
        </div>
      )}

      <RequestFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={createRequest}
      />
    </div>
  );
}
