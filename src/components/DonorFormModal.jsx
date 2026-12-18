"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { BLOOD_GROUPS, CITIES } from "@/lib/blood";

const EMPTY_DONOR = {
  name: "",
  bloodGroup: "O+",
  sex: "male",
  city: "Bengaluru",
  area: "",
  distanceKm: 5,
  phone: "",
  lastDonationDate: "",
  totalDonations: 0,
  available: true,
};

export default function DonorFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
}) {
  const [form, setForm] = useState(EMPTY_DONOR);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setForm(
        initialData
          ? {
              name: initialData.name || "",
              bloodGroup: initialData.bloodGroup || "O+",
              sex: initialData.sex || "male",
              city: initialData.city || "Bengaluru",
              area: initialData.area || "",
              distanceKm: initialData.distanceKm ?? 5,
              phone: initialData.phone || "",
              lastDonationDate: initialData.lastDonationDate || "",
              totalDonations: initialData.totalDonations ?? 0,
              available: initialData.available !== false,
            }
          : EMPTY_DONOR
      );
      setErrors({});
      setSubmitError("");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Enter donor name.";
    const digits = form.phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      next.phone = "Enter a valid 10-digit mobile number.";
    }
    if (!form.city.trim()) next.city = "Select a city.";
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
        distanceKm: Number(form.distanceKm) || 5,
        totalDonations: Number(form.totalDonations) || 0,
        phone: form.phone.replace(/\D/g, ""),
      });
      onClose();
    } catch (err) {
      setSubmitError(err.message || "Could not save donor.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? "Edit donor" : "Register voluntary donor"}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {initialData ? `Edit donor · ${initialData.id}` : "Register voluntary donor"}
            </h2>
            <p className="text-xs text-zinc-500">
              Cooldown is calculated automatically (90 days men, 120 days women).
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
                Full name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="e.g., Kavya Nair"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Blood group *
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => handleChange("bloodGroup", e.target.value)}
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
                Eligibility rule (NBTC)
              </label>
              <select
                value={form.sex}
                onChange={(e) => handleChange("sex", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                <option value="male">90-day cooldown (male)</option>
                <option value="female">120-day cooldown (female)</option>
              </select>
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
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Locality / Area
              </label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => handleChange("area", e.target.value)}
                placeholder="e.g., HSR Layout"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Phone number *
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
                placeholder="10-digit mobile"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Approx. distance (km)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="150"
                value={form.distanceKm}
                onChange={(e) => handleChange("distanceKm", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Last donation date
              </label>
              <input
                type="date"
                value={form.lastDonationDate}
                onChange={(e) => handleChange("lastDonationDate", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Past donations
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.totalDonations}
                onChange={(e) => handleChange("totalDonations", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(e) => handleChange("available", e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
            />
            Available to receive verified emergency alerts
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
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {submitting ? "Saving..." : initialData ? "Save changes" : "Add donor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
