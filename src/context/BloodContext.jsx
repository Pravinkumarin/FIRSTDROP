"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

const BloodContext = createContext(null);
const readOnly = process.env.NODE_ENV === "production";

export function BloodProvider({ children }) {
  const [requests, setRequests] = useState([]);
  const [donors, setDonors] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [reqRes, donorRes, invRes] = await Promise.all([
        fetch("/api/requests", { cache: "no-store" }),
        fetch("/api/donors", { cache: "no-store" }),
        fetch("/api/inventory", { cache: "no-store" }),
      ]);

      if (!reqRes.ok || !donorRes.ok || !invRes.ok) {
        throw new Error("Unable to load live data from server.");
      }

      const [reqData, donorData, invData] = await Promise.all([
        reqRes.json(),
        donorRes.json(),
        invRes.json(),
      ]);

      setRequests(Array.isArray(reqData.requests) ? reqData.requests : []);
      setDonors(Array.isArray(donorData.donors) ? donorData.donors : []);
      setInventory(Array.isArray(invData.inventory) ? invData.inventory : []);
    } catch (err) {
      setError(err.message || "Something went wrong while fetching data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const createRequest = useCallback(
    async (payload) => {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create request.");
      setRequests((prev) => [data.request, ...prev]);
      showToast(`Request ${data.request.id} posted`);
      return data.request;
    },
    [showToast]
  );

  const updateRequest = useCallback(
    async (id, payload) => {
      const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update request.");
      setRequests((prev) =>
        prev.map((item) => (item.id === id ? data.request : item))
      );
      showToast(`Request ${id} updated`);
      return data.request;
    },
    [showToast]
  );

  const deleteRequest = useCallback(
    async (id) => {
      const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete request.");
      setRequests((prev) => prev.filter((item) => item.id !== id));
      showToast(`Request ${id} removed`);
      return true;
    },
    [showToast]
  );

  const createDonor = useCallback(
    async (payload) => {
      const res = await fetch("/api/donors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add donor.");
      setDonors((prev) => [data.donor, ...prev]);
      showToast(`${data.donor.name} added to donors`);
      return data.donor;
    },
    [showToast]
  );

  const updateDonor = useCallback(
    async (id, payload) => {
      const res = await fetch(`/api/donors/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update donor.");
      setDonors((prev) =>
        prev.map((item) => (item.id === id ? data.donor : item))
      );
      showToast(`Donor profile updated`);
      return data.donor;
    },
    [showToast]
  );

  const deleteDonor = useCallback(
    async (id) => {
      const res = await fetch(`/api/donors/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete donor.");
      setDonors((prev) => prev.filter((item) => item.id !== id));
      showToast("Donor removed");
      return true;
    },
    [showToast]
  );

  const updateInventoryUnit = useCallback(
    async (payload) => {
      const res = await fetch("/api/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update inventory.");
      setInventory(Array.isArray(data.inventory) ? data.inventory : []);
      showToast(`${payload.bloodGroup} stock updated`);
      return data.item;
    },
    [showToast]
  );

  const value = {
    requests,
    donors,
    inventory,
    loading,
    error,
    readOnly,
    cityFilter,
    setCityFilter,
    toast,
    setToast,
    showToast,
    refreshAll,
    createRequest,
    updateRequest,
    deleteRequest,
    createDonor,
    updateDonor,
    deleteDonor,
    updateInventoryUnit,
  };

  return <BloodContext.Provider value={value}>{children}</BloodContext.Provider>;
}

export function useBlood() {
  const ctx = useContext(BloodContext);
  if (!ctx) {
    throw new Error("useBlood must be used inside a BloodProvider.");
  }
  return ctx;
}
