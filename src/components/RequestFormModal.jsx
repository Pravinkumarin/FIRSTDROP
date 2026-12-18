"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { BLOOD_GROUPS, CITIES } from "@/lib/blood";

const EMPTY_FORM = {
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
};

export default function RequestFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setForm(
        initialData
          ? {
              patientName: initialData.patientName || "",
              bloodGroup: initialData.bloodGroup || "O-",
              unitsNeeded: initialData.unitsNeeded || 1,
              hospitalName: initialData.hospitalName || "",
              city: initialData.city || "Bengaluru",
              contactName: initialData.contactName || "",
              contactPhone: initialData.contactPhone || "",
              urgency: initialData.urgency || "Urgent",
              neededBy: initialData.neededBy || "",
              notes: initialData.notes || "",
              verified: Boolean(initialData.verified),
            }
          : EMPTY_FORM
      );
      setErrors({});
      setSubmitError("");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  }

  function validate() {
    const next = {};
    if (!form.patientName.trim()) next.patientName = "Enter patient name.";
    if (!form.hospitalName.trim()) next.hospitalName = "Enter hospital name.";
    if (!form.city.trim()) next.city = "Select a city.";
    const digits = form.contactPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      next.contactPhone = "Enter a valid 10-digit mobile number.";
    }
    const units = Number(form.unitsNeeded);
    if (!Number.isFinite(units) || units < 1 || units > 20) {
      next.unitsNeeded = "Units must be between 1 and 20.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit({
        ...form,
        unitsNeeded: Number(form.unitsNeeded),
        contactPhone: form.contactPhone.replace(/\D/g, ""),
      });
      onClose();
    } catch (err) {
      setSubmitError(err.message || "Could not save request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? "Edit blood request" : "Post blood request"}
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {initialData ? `Edit request ${initialData.id}` : "Post urgent blood request"}
            </h2>
            <p className="text-xs text-zinc-500">
              Voluntary donations only — never mention payment or cash rewards.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5" noValidate>
          {submitError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {submitError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Patient name *
              </label>
              <input
                type="text"
                value={form.patientName}
                onChange={(e) => handleChange("patientName", e.target.value)}
                placeholder="e.g., Ramesh Kumar"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
              {errors.patientName && (
                <p className="mt-1 text-xs text-red-600">{errors.patientName}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Blood group *
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => handleChange("bloodGroup", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-zinc-900"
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
                Units needed *
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.unitsNeeded}
                onChange={(e) => handleChange("unitsNeeded", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
              {errors.unitsNeeded && (
                <p className="mt-1 text-xs text-red-600">{errors.unitsNeeded}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Hospital & ward *
              </label>
              <input
                type="text"
                value={form.hospitalName}
                onChange={(e) => handleChange("hospitalName", e.target.value)}
                placeholder="e.g., Manipal Hospital, ICU"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
              {errors.hospitalName && (
                <p className="mt-1 text-xs text-red-600">{errors.hospitalName}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                City *
              </label>
              <select
                value={form.city}
                onChange={(e) => handleChange("city", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {errors.city && (
                <p className="mt-1 text-xs text-red-600">{errors.city}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Contact person
              </label>
              <input
                type="text"
                value={form.contactName}
                onChange={(e) => handleChange("contactName", e.target.value)}
                placeholder="e.g., Dr. Nair / Family"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Phone number *
              </label>
              <input
                type="tel"
                value={form.contactPhone}
                onChange={(e) => handleChange("contactPhone", e.target.value)}
                placeholder="10-digit mobile"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
              {errors.contactPhone && (
                <p className="mt-1 text-xs text-red-600">{errors.contactPhone}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Urgency
              </label>
              <select
                value={form.urgency}
                onChange={(e) => handleChange("urgency", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                <option value="Critical">Critical (hours)</option>
                <option value="Urgent">Urgent (today / tomorrow)</option>
                <option value="Standard">Standard (scheduled)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Needed by
              </label>
              <input
                type="text"
                value={form.neededBy}
                onChange={(e) => handleChange("neededBy", e.target.value)}
                placeholder="e.g., Today, before 6 PM"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Notes for donors
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                placeholder="Gate number, blood bank hours, ID required..."
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={form.verified}
              onChange={(e) => handleChange("verified", e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
            />
            Confirmed directly with the hospital blood bank desk
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : initialData
                  ? "Save changes"
                  : "Publish request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
