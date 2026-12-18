"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  MessageSquareText,
} from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import { BLOOD_GROUPS, CITIES } from "@/lib/blood";

const SAMPLE_VALID = `URGENT!! Need 2 units of O negative blood for patient Aditya Verma admitted at Manipal Hospital ICU, Bengaluru. Accident case, surgery today before 6 PM. Please call brother Rohan on 9845123490 immediately. Kindly share.`;

const SAMPLE_SKETCHY = `Pls fwd in every group!! Very urgent A+ blood needed tomorrow, will pay Rs 3000 cash immediately to whoever comes to donate!! Ping fast forwarded many times.`;

export default function ParseMessagePage() {
  const router = useRouter();
  const { createRequest, showToast } = useBlood();

  const [rawMessage, setRawMessage] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const [parsedMeta, setParsedMeta] = useState(null);

  const [form, setForm] = useState({
    patientName: "",
    bloodGroup: "O-",
    unitsNeeded: 1,
    hospitalName: "",
    city: "Bengaluru",
    contactName: "",
    contactPhone: "",
    urgency: "Urgent",
    neededBy: "",
    notes: "",
    verified: false,
  });
  const [formError, setFormError] = useState("");
  const [publishing, setPublishing] = useState(false);

  async function handleAnalyze(textToParse) {
    const text = (textToParse ?? rawMessage).trim();
    if (text.length < 10) {
      setParseError("Paste a short blood request message first.");
      return;
    }
    setParsing(true);
    setParseError("");
    setFormError("");
    try {
      const res = await fetch("/api/ai/parse-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not analyze message.");

      const r = data.result;
      setParsedMeta({
        provider: data.provider,
        missingFields: r.missingFields || [],
        redFlags: r.redFlags || [],
        confidenceScore: r.confidenceScore ?? 0,
        cleanedSummary: r.cleanedSummary || "",
      });

      setForm((prev) => ({
        ...prev,
        patientName: r.patientName || prev.patientName,
        bloodGroup: r.bloodGroup || prev.bloodGroup,
        unitsNeeded: r.unitsNeeded || 1,
        hospitalName: r.hospitalName || prev.hospitalName,
        city: CITIES.includes(r.city) ? r.city : prev.city,
        contactName: r.contactName || prev.contactName,
        contactPhone: r.contactPhone || prev.contactPhone,
        urgency: r.urgency || "Urgent",
        neededBy: r.neededBy || prev.neededBy,
        notes: r.cleanedSummary || text.slice(0, 180),
        verified: false,
      }));
    } catch (err) {
      setParseError(err.message || "Parsing failed.");
    } finally {
      setParsing(false);
    }
  }

  async function handlePublish(e) {
    e.preventDefault();
    setFormError("");
    if (!form.patientName.trim()) {
      setFormError("Confirm or enter the patient name before publishing.");
      return;
    }
    if (!form.hospitalName.trim()) {
      setFormError("Confirm the hospital name before publishing.");
      return;
    }
    const digits = form.contactPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setFormError("Enter a valid 10-digit contact phone number.");
      return;
    }

    setPublishing(true);
    try {
      const created = await createRequest({
        ...form,
        unitsNeeded: Number(form.unitsNeeded) || 1,
        contactPhone: digits,
      });
      showToast(`Published clean request ${created.id}`);
      router.push(`/requests/${created.id}`);
    } catch (err) {
      setFormError(err.message || "Could not publish request.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Clean a WhatsApp Forward
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-600">
          Paste a messy forwarded emergency message. FirstDrop extracts the
          structured details, flags missing info or illegal payment language,
          and lets you verify everything before posting live.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Input panel */}
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <MessageSquareText className="h-4 w-4 text-zinc-500" />
              Raw forwarded message
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setRawMessage(SAMPLE_VALID);
                handleAnalyze(SAMPLE_VALID);
              }}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Try urgent valid sample
            </button>
            <button
              type="button"
              onClick={() => {
                setRawMessage(SAMPLE_SKETCHY);
                handleAnalyze(SAMPLE_SKETCHY);
              }}
              className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              Try risky / sketchy sample
            </button>
          </div>

          <textarea
            rows={7}
            value={rawMessage}
            onChange={(e) => setRawMessage(e.target.value)}
            placeholder="Paste an SMS or WhatsApp forward here..."
            className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3.5 text-sm leading-relaxed outline-none focus:border-zinc-900 focus:bg-white"
          />

          {parseError && (
            <p className="text-xs font-medium text-red-600">{parseError}</p>
          )}

          <button
            type="button"
            onClick={() => handleAnalyze()}
            disabled={parsing}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {parsing ? "Extracting details..." : "Extract & check red flags"}
          </button>

          {parsedMeta && (
            <div className="space-y-3 border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-800">
                  Verifiability score: {parsedMeta.confidenceScore}/100
                </span>
                <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-zinc-600">
                  {parsedMeta.provider === "gemini"
                    ? "Powered by Gemini"
                    : "Smart fallback parser"}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    parsedMeta.confidenceScore >= 70
                      ? "bg-emerald-600"
                      : parsedMeta.confidenceScore >= 45
                        ? "bg-amber-500"
                        : "bg-red-600"
                  }`}
                  style={{ width: `${parsedMeta.confidenceScore}%` }}
                />
              </div>

              {parsedMeta.provider !== "gemini" && (
                <p className="text-[11px] text-zinc-500">
                  Add <code className="font-mono">GEMINI_API_KEY</code> in{" "}
                  <code className="font-mono">.env.local</code> to switch from
                  local fallback extraction to full Google Gemini AI.
                </p>
              )}

              {parsedMeta.redFlags.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-red-200 bg-red-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                    <AlertTriangle className="h-4 w-4" />
                    Red flags detected
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-red-700">
                    {parsedMeta.redFlags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedMeta.missingFields.length > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                  <p className="font-semibold">Still needed to verify:</p>
                  <p className="mt-1">{parsedMeta.missingFields.join(" · ")}</p>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  All key verification fields extracted. Review on the right.
                </div>
              )}
            </div>
          )}
        </section>

        {/* Editable verified form */}
        <form
          onSubmit={handlePublish}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"
          noValidate
        >
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Review & publish clean request
            </h2>
            <p className="text-xs text-zinc-500">
              Never publish blindly — confirm every extracted field first.
            </p>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Patient name *
              </label>
              <input
                type="text"
                value={form.patientName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, patientName: e.target.value }))
                }
                placeholder="Confirm patient name"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Blood group
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) =>
                  setForm((p) => ({ ...p, bloodGroup: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-zinc-900"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Units needed
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.unitsNeeded}
                onChange={(e) =>
                  setForm((p) => ({ ...p, unitsNeeded: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Hospital name *
              </label>
              <input
                type="text"
                value={form.hospitalName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hospitalName: e.target.value }))
                }
                placeholder="Hospital & ward"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                City
              </label>
              <select
                value={form.city}
                onChange={(e) =>
                  setForm((p) => ({ ...p, city: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Contact phone *
              </label>
              <input
                type="tel"
                value={form.contactPhone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, contactPhone: e.target.value }))
                }
                placeholder="10-digit mobile"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Urgency
              </label>
              <select
                value={form.urgency}
                onChange={(e) =>
                  setForm((p) => ({ ...p, urgency: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                <option value="Critical">Critical</option>
                <option value="Urgent">Urgent</option>
                <option value="Standard">Standard</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Needed by
              </label>
              <input
                type="text"
                value={form.neededBy}
                onChange={(e) =>
                  setForm((p) => ({ ...p, neededBy: e.target.value }))
                }
                placeholder="e.g., Today, before 6 PM"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Clean summary / donor notes
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) =>
                  setForm((p) => ({ ...p, notes: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={form.verified}
              onChange={(e) =>
                setForm((p) => ({ ...p, verified: e.target.checked }))
              }
              className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
            />
            I confirmed this directly with the hospital blood bank
          </label>

          <button
            type="submit"
            disabled={publishing}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {publishing ? "Publishing..." : "Publish to live requests"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
