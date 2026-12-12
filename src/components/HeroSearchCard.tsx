"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const CATEGORY_OPTIONS = [
  { label: "1 BHK", value: "ONE_BHK" },
  { label: "2 BHK", value: "TWO_BHK" },
  { label: "Room", value: "SINGLE_ROOM" },
  { label: "PG", value: "PG_HOSTEL" },
] as const;

export function HeroSearchCard() {
  const router = useRouter();
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [category, setCategory] = useState<string>("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (minRent.trim()) params.set("minRent", minRent.trim());
    if (maxRent.trim()) params.set("maxRent", maxRent.trim());
    if (city.trim()) params.set("city", city.trim());
    if (locality.trim()) params.set("locality", locality.trim());
    if (category) params.set("category", category);
    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6 shadow-[0_10px_30px_-10px_rgba(25,59,50,0.08)]"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Min Rent (₹)
          </span>
          <input
            type="number"
            min={0}
            value={minRent}
            onChange={(e) => setMinRent(e.target.value)}
            placeholder="e.g. 5000"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Max Rent (₹)
          </span>
          <input
            type="number"
            min={0}
            value={maxRent}
            onChange={(e) => setMaxRent(e.target.value)}
            placeholder="e.g. 12000"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            City
          </span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Any city (e.g. Hyderabad)"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Locality
          </span>
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Any locality (e.g. Madhapur)"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_OPTIONS.map((option) => {
            const active = category === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  setCategory(active ? "" : option.value)
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                    : "border border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D] hover:border-[#193B32]/40"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          className="rounded-full bg-[#193B32] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer"
        >
          Search homes
        </button>
      </div>
    </form>
  );
}
