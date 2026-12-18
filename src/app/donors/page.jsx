"use client";

import { useState, useMemo } from "react";
import { Plus, Search, Pencil, Trash2, Phone, MapPin, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import {
  BLOOD_GROUPS,
  getEligibilityInfo,
  formatRelativeDate,
  maskPhone,
} from "@/lib/blood";
import BloodBadge from "@/components/BloodBadge";
import DonorFormModal from "@/components/DonorFormModal";
import LoadingState from "@/components/LoadingState";
import EmptyState from "@/components/EmptyState";

export default function DonorsPage() {
  const {
    donors,
    loading,
    cityFilter,
    readOnly,
    createDonor,
    updateDonor,
    deleteDonor,
  } = useBlood();

  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("All");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [revealedIds, setRevealedIds] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState("");

  function toggleReveal(id) {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return donors.filter((donor) => {
      if (cityFilter !== "All" && donor.city !== cityFilter) return false;
      if (groupFilter !== "All" && donor.bloodGroup !== groupFilter) return false;
      if (eligibleOnly) {
        if (!donor.available || !getEligibilityInfo(donor).eligible) return false;
      }
      if (q) {
        const hay = `${donor.id} ${donor.name} ${donor.area} ${donor.city} ${donor.bloodGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [donors, cityFilter, groupFilter, eligibleOnly, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Voluntary Donors
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Automatic NBTC eligibility cooldown tracking (90 days men, 120 days
            women) so donors are never asked too soon.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          Add donor
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p>
          <strong>Privacy protection:</strong> Donor phone numbers are masked by
          default to prevent spam and harassment. In production, direct contact
          is only unlocked for verified hospital blood banks after a donor
          accepts a request. Seeded profiles shown here are sample demo data.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, area, city, blood group..."
            className="w-full rounded-lg border border-zinc-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-zinc-900"
          />
        </div>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          aria-label="Filter donors by blood group"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
        >
          <option value="All">All blood groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
          />
          Eligible & available only
        </label>
      </div>

      {loading ? (
        <LoadingState label="Loading donors..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No donors match these filters"
          description="Try showing donors in cooldown or switching cities."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((donor) => {
            const elig = getEligibilityInfo(donor);
            const ready = elig.eligible && donor.available;
            const revealed = Boolean(revealedIds[donor.id]);

            return (
              <div
                key={donor.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <BloodBadge group={donor.bloodGroup} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900">
                          {donor.name}
                        </h3>
                        <span className="font-mono text-[11px] text-zinc-400">
                          {donor.id}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {donor.area}, {donor.city} · {donor.distanceKm} km
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-600 tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-zinc-400" />
                        <span>
                          {revealed ? `+91 ${donor.phone}` : maskPhone(donor.phone)}
                        </span>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(donor.id)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                            title="Hospital desk demo toggle"
                          >
                            {revealed ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Hide
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                Reveal
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      ready
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : !donor.available
                          ? "border-zinc-200 bg-zinc-100 text-zinc-600"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {!donor.available ? "Paused" : elig.statusLabel}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs">
                  <div className="text-zinc-500">
                    Last donated:{" "}
                    <span className="font-medium text-zinc-700">
                      {formatRelativeDate(donor.lastDonationDate)}
                    </span>{" "}
                    · {donor.totalDonations}x total
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateDonor(donor.id, { available: !donor.available })
                      }
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      {donor.available ? "Pause" : "Resume"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(donor);
                        setModalOpen(true);
                      }}
                      className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100"
                      aria-label={`Edit ${donor.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteId === donor.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDonor(donor.id);
                            setConfirmDeleteId("");
                          }}
                          className="rounded-md bg-red-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId("")}
                          className="rounded-md border border-zinc-200 px-2 py-1 text-[11px] text-zinc-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(donor.id)}
                        className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`Remove ${donor.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DonorFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        initialData={editing}
        onSubmit={(payload) =>
          editing ? updateDonor(editing.id, payload) : createDonor(payload)
        }
      />
    </div>
  );
}
