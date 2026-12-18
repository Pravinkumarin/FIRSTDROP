"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, MapPin } from "lucide-react";
import { useBlood } from "@/context/BloodContext";
import { CITIES } from "@/lib/blood";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/requests", label: "Requests" },
  { href: "/parse", label: "Clean Forward" },
  { href: "/donors", label: "Donors" },
  { href: "/hospital", label: "Hospital Desk" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { cityFilter, setCityFilter, requests } = useBlood();

  const criticalCount = requests.filter(
    (r) => r.status === "Open" && r.urgency === "Critical"
  ).length;

  function isActive(href) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-700 text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 2.2c-.4 0-7.2 8.2-7.2 13.1a7.2 7.2 0 1 0 14.4 0C19.2 10.4 12.4 2.2 12 2.2z" />
            </svg>
          </span>
          <span className="text-lg font-semibold tracking-tight text-zinc-900">
            FirstDrop
          </span>
          {criticalCount > 0 && (
            <span className="hidden rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 border border-red-200 sm:inline-flex">
              {criticalCount} critical
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(link.href)
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <label className="hidden items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 lg:flex">
            <MapPin className="h-3.5 w-3.5 text-zinc-500" />
            <span className="sr-only">Filter by city</span>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="bg-transparent text-xs font-medium text-zinc-800 outline-none"
            >
              <option value="All">All cities</option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-zinc-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded-md px-3 py-2 text-sm font-medium ${
                  isActive(link.href)
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-zinc-100 pt-3">
            <MapPin className="h-4 w-4 text-zinc-500" />
            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setOpen(false);
              }}
              className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-sm text-zinc-800"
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
      )}
    </header>
  );
}
