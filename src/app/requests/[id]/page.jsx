"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  Phone,
  MapPin,
  Clock,
  Pencil,
  Trash2,
  Copy,
  Check,
  Sparkles,
  Minus,
  Plus,
} from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import {
  COMPATIBLE_DONORS_FOR,
  urgencyBadgeStyle,
  statusBadgeStyle,
  formatEmergencyAlert,
  maskPhone,
} from "@/lib/blood";
import BloodBadge from "@/components/BloodBadge";
import RequestFormModal from "@/components/RequestFormModal";
import LoadingState from "@/components/LoadingState";

const STATUS_OPTIONS = ["Open", "Matched", "Fulfilled", "Closed"];

export default function RequestDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const {
    requests,
    loading,
    updateRequest,
    deleteRequest,
    showToast,
  } = useBlood();

  const request = requests.find((r) => r.id === id);

  const [editOpen, setEditOpen] = useState(false);
  const [ranking, setRanking] = useState(null);
  const [rankLoading, setRankLoading] = useState(false);
  const [rankError, setRankError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pingedIds, setPingedIds] = useState({});

  useEffect(() => {
    setRanking(null);
    setRankError("");
  }, [id]);

  async function runDonorMatch() {
    setRankLoading(true);
    setRankError("");
    try {
      const res = await fetch("/api/ai/rank-donors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not rank donors.");
      setRanking(data);
    } catch (err) {
      setRankError(err.message || "Matching failed.");
    } finally {
      setRankLoading(false);
    }
  }

  async function handleCopy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      showToast("Copied to clipboard");
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      showToast("Copy failed — select text manually", "error");
    }
  }

  async function handleDelete() {
    try {
      await deleteRequest(id);
      router.push("/requests");
    } catch (err) {
      showToast(err.message || "Delete failed", "error");
    }
  }

  if (loading && !request) {
    return <LoadingState label="Loading request details..." />;
  }

  if (!request) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-zinc-900">
          Request {id} not found
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          It may have been closed or removed.
        </p>
        <Link
          href="/requests"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to requests
        </Link>
      </div>
    );
  }

  const compatibleGroups = COMPATIBLE_DONORS_FOR[request.bloodGroup] || [];
  const outreachText = ranking?.outreachMessage || formatEmergencyAlert(request);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          All requests
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-600"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Main summary card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <BloodBadge group={request.bloodGroup} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                  {request.patientName}
                </h1>
                <span className="font-mono text-xs text-zinc-400">
                  {request.id}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-600">
                <MapPin className="h-4 w-4 text-zinc-400" />
                {request.hospitalName}, {request.city}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${urgencyBadgeStyle(
                    request.urgency
                  )}`}
                >
                  {request.urgency}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeStyle(
                    request.status
                  )}`}
                >
                  {request.status}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateRequest(request.id, { verified: !request.verified })
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    request.verified
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  {request.verified ? (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Hospital verified (click to unverify)
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Mark verified
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-4 sm:w-auto">
            <div>
              <p className="text-xs text-zinc-500">Units fulfilled</p>
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  disabled={request.unitsFulfilled <= 0}
                  onClick={() =>
                    updateRequest(request.id, {
                      unitsFulfilled: request.unitsFulfilled - 1,
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                  aria-label="Decrease fulfilled units"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums text-base font-bold text-zinc-900">
                  {request.unitsFulfilled}/{request.unitsNeeded}
                </span>
                <button
                  type="button"
                  disabled={request.unitsFulfilled >= request.unitsNeeded}
                  onClick={() => {
                    const nextVal = request.unitsFulfilled + 1;
                    updateRequest(request.id, {
                      unitsFulfilled: nextVal,
                      status:
                        nextVal >= request.unitsNeeded ? "Fulfilled" : "Matched",
                    });
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                  aria-label="Increase fulfilled units"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-500">Status</label>
              <select
                value={request.status}
                onChange={(e) =>
                  updateRequest(request.id, { status: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 outline-none focus:border-zinc-900"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 border-t border-zinc-100 pt-5 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">Needed by</p>
            <p className="mt-1 flex items-center gap-1.5 font-medium text-zinc-900">
              <Clock className="h-4 w-4 text-zinc-400" />
              {request.neededBy}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500">Contact</p>
            <div className="mt-1 flex items-center gap-2">
              <Phone className="h-4 w-4 text-zinc-400" />
              <span className="font-medium text-zinc-900">
                {request.contactName} ·{" "}
                <span className="tabular-nums">{request.contactPhone}</span>
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500">
              Compatible donor groups (RBC)
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {compatibleGroups.map((g) => (
                <BloodBadge key={g} group={g} size="sm" />
              ))}
            </div>
          </div>
        </div>

        {request.notes && (
          <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
            {request.notes}
          </div>
        )}
      </section>

      {/* AI Smart Donor Ranker */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                <Sparkles className="h-4 w-4 text-red-700" />
                Smart donor ranking
              </h2>
              <p className="text-xs text-zinc-500">
                Medical compatibility is strictly enforced in code. Donors are
                ranked by cooldown status, distance, exact match, and
                reliability.
              </p>
            </div>

            <button
              type="button"
              onClick={runDonorMatch}
              disabled={rankLoading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {rankLoading ? "Ranking..." : ranking ? "Re-rank donors" : "Find best donors"}
            </button>
          </div>

          {rankError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {rankError}
            </div>
          )}

          {!ranking && !rankLoading && (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-8 text-center">
              <p className="text-sm font-medium text-zinc-800">
                Run matching to see who to contact first
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500">
                Instead of blasting 500 people, FirstDrop surfaces the closest
                eligible donors and protects rare O- reserves when exact matches
                exist.
              </p>
            </div>
          )}

          {rankLoading && <LoadingState label="Ranking compatible donors..." />}

          {ranking && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs">
                <span className="text-zinc-700">{ranking.strategyNote}</span>
                <span className="shrink-0 rounded-full border border-zinc-300 bg-white px-2 py-0.5 font-medium text-zinc-600">
                  {ranking.provider === "gemini" ? "Gemini AI" : "Smart engine"}
                </span>
              </div>

              {ranking.matches.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  No compatible donors found in the directory yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {ranking.matches.map((entry, idx) => (
                    <div
                      key={entry.donor.id}
                      className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-1 w-5 shrink-0 font-mono text-xs font-semibold text-zinc-400">
                          #{idx + 1}
                        </span>
                        <BloodBadge group={entry.donor.bloodGroup} size="sm" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-zinc-900">
                              {entry.donor.name}
                            </p>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                entry.eligibility.eligible &&
                                entry.donor.available
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-zinc-200 bg-zinc-100 text-zinc-600"
                              }`}
                            >
                              {!entry.donor.available
                                ? "Paused"
                                : entry.eligibility.statusLabel}
                            </span>
                            {entry.exactMatch && (
                              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                                Exact match
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {entry.donor.area}, {entry.donor.city} ·{" "}
                            {entry.distanceKm} km · {entry.donor.responseRate}%
                            response
                          </p>
                          <p className="mt-1 text-xs text-zinc-700">
                            {entry.reasonSummary}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
                        <span className="tabular-nums text-xs font-bold text-zinc-900">
                          Score {entry.score}/100
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPingedIds((prev) => ({
                                ...prev,
                                [entry.donor.id]: true,
                              }));
                              showToast(
                                `Alert queued for ${entry.donor.name} (phone stays masked until they accept)`
                              );
                            }}
                            disabled={Boolean(pingedIds[entry.donor.id])}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                              pingedIds[entry.donor.id]
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800"
                            }`}
                          >
                            {pingedIds[entry.donor.id] ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Alerted
                              </>
                            ) : (
                              "Send alert"
                            )}
                          </button>
                          <span className="hidden text-[11px] text-zinc-400 tabular-nums sm:inline">
                            {maskPhone(entry.donor.phone)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Shareable verified alert */}
        <aside className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-zinc-900">
            Ready-to-send alert
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Clean, calm message formatted for SMS or WhatsApp groups without
            panic spam.
          </p>

          <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 font-sans text-xs leading-relaxed text-zinc-800">
            {outreachText}
          </pre>

          <button
            type="button"
            onClick={() => handleCopy(outreachText, "alert")}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            {copiedId === "alert" ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copied alert
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy verified alert
              </>
            )}
          </button>
        </aside>
      </div>

      <RequestFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={request}
        onSubmit={(payload) => updateRequest(request.id, payload)}
      />
    </div>
  );
}
