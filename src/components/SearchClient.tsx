"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { ListingPhoto } from "@/components/ListingPhoto";
import {
  formatINR,
  formatRelativeConfirmation,
  FURNISHING_LABELS,
  GENDER_LABELS,
  getInitialMoveInAmount,
  HOUSE_CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
} from "@/lib/listings";
import type { SearchSortOption } from "@/lib/search";

export interface PublicListingCard {
  id: string;
  title: string;
  description: string | null;
  listingType: "WHOLE_HOUSE" | "HOSTEL_BED";
  houseCategory: "ONE_BHK" | "TWO_BHK" | "STUDIO" | "SINGLE_ROOM" | "PG_HOSTEL";
  gender: "BOYS" | "GIRLS" | null;
  city: string;
  locality: string;
  monthlyRent: number;
  securityDeposit: number;
  maintenance: number;
  furnishing: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  bedrooms: number;
  bathrooms: number;
  floorInfo: string | null;
  bedCount: number;
  photos: string[];
  lastConfirmedAt: string;
}

export interface SearchInitialFilters {
  city: string;
  locality: string;
  minRent: string;
  maxRent: string;
  categories: string[];
  furnishings: string[];
  listingType: string;
  gender: string;
  sort: SearchSortOption;
}

const CATEGORY_OPTIONS = [
  { label: "1 BHK", value: "ONE_BHK" },
  { label: "2 BHK", value: "TWO_BHK" },
  { label: "Studio", value: "STUDIO" },
  { label: "Single room", value: "SINGLE_ROOM" },
  { label: "Hostel / PG", value: "PG_HOSTEL" },
];

const FURNISHING_OPTIONS = [
  { label: "Furnished", value: "FURNISHED" },
  { label: "Semi-furnished", value: "SEMI_FURNISHED" },
  { label: "Unfurnished", value: "UNFURNISHED" },
];

export function SearchClient({
  listings,
  initialFilters,
}: {
  listings: PublicListingCard[];
  initialFilters: SearchInitialFilters;
}) {
  const router = useRouter();
  const [city, setCity] = useState(initialFilters.city);
  const [locality, setLocality] = useState(initialFilters.locality);
  const [minRent, setMinRent] = useState(initialFilters.minRent);
  const [maxRent, setMaxRent] = useState(initialFilters.maxRent);
  const [categories, setCategories] = useState<string[]>(initialFilters.categories);
  const [furnishings, setFurnishings] = useState<string[]>(
    initialFilters.furnishings
  );
  const [listingType, setListingType] = useState(initialFilters.listingType);
  const [gender, setGender] = useState(initialFilters.gender);
  const [sort, setSort] = useState<SearchSortOption>(initialFilters.sort);

  function pushQuery(nextSort: SearchSortOption = sort) {
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (locality.trim()) params.set("locality", locality.trim());
    if (minRent.trim()) params.set("minRent", minRent.trim());
    if (maxRent.trim()) params.set("maxRent", maxRent.trim());
    if (categories.length > 0) params.set("category", categories.join(","));
    if (furnishings.length > 0) params.set("furnishing", furnishings.join(","));
    if (listingType) params.set("listingType", listingType);
    if (gender) params.set("gender", gender);
    if (nextSort && nextSort !== "recently_confirmed") {
      params.set("sort", nextSort);
    }
    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  }

  function handleApply(e: React.FormEvent) {
    e.preventDefault();
    pushQuery(sort);
  }

  function toggleValue(
    value: string,
    list: string[],
    setter: (next: string[]) => void
  ) {
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  }

  const locationHeading =
    initialFilters.locality && initialFilters.city
      ? `Homes in ${initialFilters.locality}, ${initialFilters.city}`
      : initialFilters.city
        ? `Homes in ${initialFilters.city}`
        : initialFilters.locality
          ? `Homes in ${initialFilters.locality}`
          : "Available rental homes & hostel beds";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-medium text-[#1C201D]">
            {locationHeading}
          </h1>
          <p className="mt-1.5 text-sm text-[#5E645D]">
            {listings.length}{" "}
            {listings.length === 1 ? "available listing" : "available listings"}
            {initialFilters.minRent || initialFilters.maxRent
              ? ` · Budget ${
                  initialFilters.minRent
                    ? formatINR(Number(initialFilters.minRent))
                    : "₹0"
                } to ${
                  initialFilters.maxRent
                    ? formatINR(Number(initialFilters.maxRent))
                    : "Any"
                }`
              : ""}
          </p>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#5E645D]">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(e) => {
              const nextSort = e.target.value as SearchSortOption;
              setSort(nextSort);
              pushQuery(nextSort);
            }}
            className="rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32]"
          >
            <option value="recently_confirmed">Most recently confirmed</option>
            <option value="lowest_rent">Lowest rent</option>
          </select>
        </label>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Filter Sidebar */}
        <aside className="lg:col-span-3">
          <form
            onSubmit={handleApply}
            className="rounded-2xl border border-[#E4DDD0] bg-white p-5 space-y-5"
          >
            <div className="space-y-3">
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                  City
                </span>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Hyderabad"
                  className="mt-1.5 w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                  Locality
                </span>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g., Madhapur"
                  className="mt-1.5 w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
                />
              </label>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                Monthly Rent (₹)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={minRent}
                  onChange={(e) => setMinRent(e.target.value)}
                  placeholder="Min"
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
                />
                <input
                  type="number"
                  min={0}
                  value={maxRent}
                  onChange={(e) => setMaxRent(e.target.value)}
                  placeholder="Max"
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                Gender Preference
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {[
                  { label: "All", value: "" },
                  { label: "Boys", value: "BOYS" },
                  { label: "Girls", value: "GIRLS" },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setGender(opt.value)}
                    className={`rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      gender === opt.value
                        ? "border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                        : "border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                Accommodation
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {[
                  { label: "All", value: "" },
                  { label: "House", value: "WHOLE_HOUSE" },
                  { label: "Hostel", value: "HOSTEL_BED" },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setListingType(opt.value)}
                    className={`rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      listingType === opt.value
                        ? "border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                        : "border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                House Type
              </p>
              <div className="mt-2.5 space-y-2 text-xs text-[#1C201D]">
                {CATEGORY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={categories.includes(opt.value)}
                      onChange={() =>
                        toggleValue(opt.value, categories, setCategories)
                      }
                      className="h-3.5 w-3.5 rounded accent-[#193B32]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                Furnishing
              </p>
              <div className="mt-2.5 space-y-2 text-xs text-[#1C201D]">
                {FURNISHING_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={furnishings.includes(opt.value)}
                      onChange={() =>
                        toggleValue(opt.value, furnishings, setFurnishings)
                      }
                      className="h-3.5 w-3.5 rounded accent-[#193B32]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-[#EFEAE0] pt-4 text-[11px] leading-relaxed text-[#5E645D]">
              Showing only listings confirmed by the owner within the last 15
              days.
            </div>

            <div className="space-y-2">
              <button
                type="submit"
                className="w-full rounded-full bg-[#193B32] py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer"
              >
                Apply filters
              </button>
              <Link
                href="/search"
                className="block w-full text-center text-xs font-medium text-[#5E645D] hover:text-[#1C201D] py-1"
              >
                Clear all filters
              </Link>
            </div>
          </form>
        </aside>

        {/* Right Listing Results */}
        <div className="lg:col-span-9 space-y-4">
          {listings.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DDD0] bg-white p-10 text-center">
              <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
                No matching homes found right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5E645D]">
                Try widening your rent range, clearing locality filters, or
                browsing all recently confirmed listings.
              </p>
              <Link
                href="/search"
                className="mt-5 inline-flex rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
              >
                Show all available listings
              </Link>
            </div>
          ) : (
            listings.map((item) => {
              const confirmedLabel = formatRelativeConfirmation(
                item.lastConfirmedAt
              );
              const initialAmount = getInitialMoveInAmount(item);

              return (
                <article
                  key={item.id}
                  className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E4DDD0] bg-white transition-shadow hover:shadow-[0_12px_28px_-14px_rgba(25,59,50,0.16)] sm:grid-cols-12"
                >
                  <Link
                    href={`/listings/${item.id}`}
                    className="sm:col-span-4 bg-[#DCD6CA] block"
                  >
                    <ListingPhoto
                      src={item.photos[0]}
                      alt={item.title}
                      listingId={item.id}
                      className="h-full w-full object-cover min-h-[190px]"
                    />
                  </Link>

                  <div className="p-5 sm:col-span-5 flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-[#EFEAE0]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#E6EFE9] px-2.5 py-0.5 text-[11px] font-medium text-[#193B32]">
                          {confirmedLabel}
                        </span>
                        {item.gender ? (
                          <span className="rounded-full bg-[#F1ECE2] px-2.5 py-0.5 text-[11px] font-medium text-[#5E645D]">
                            {GENDER_LABELS[item.gender]}
                          </span>
                        ) : null}
                        {item.listingType === "HOSTEL_BED" ? (
                          <span className="rounded-full bg-[#F4ECDB] px-2.5 py-0.5 text-[11px] font-medium text-[#8C6A2E]">
                            {item.bedCount}{" "}
                            {item.bedCount === 1 ? "bed left" : "beds left"}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl font-medium text-[#1C201D]">
                          {formatINR(item.monthlyRent)}
                        </span>
                        <span className="text-xs text-[#767B73]">
                          / {item.listingType === "HOSTEL_BED" ? "bed / month" : "month"}
                        </span>
                      </div>

                      <Link
                        href={`/listings/${item.id}`}
                        className="mt-1 block text-base font-semibold text-[#1C201D] hover:text-[#193B32]"
                      >
                        {item.title}
                      </Link>

                      <p className="mt-1 flex items-center gap-1 text-xs text-[#767B73]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>
                          {item.locality}, {item.city} ·{" "}
                          {HOUSE_CATEGORY_LABELS[item.houseCategory]} ·{" "}
                          {FURNISHING_LABELS[item.furnishing]}
                          {item.floorInfo ? ` · ${item.floorInfo}` : ""}
                        </span>
                      </p>
                    </div>

                    <p className="mt-4 rounded-xl bg-[#EEF4F0] px-3.5 py-2.5 text-xs leading-relaxed text-[#354E45]">
                      {item.description?.trim()
                        ? item.description.slice(0, 120) +
                          (item.description.length > 120 ? "..." : "")
                        : `${LISTING_TYPE_LABELS[item.listingType]} · ${item.bedrooms} bed · ${item.bathrooms} bath · Direct owner contact shared after booking confirmation.`}
                    </p>
                  </div>

                  <div className="p-5 sm:col-span-3 flex flex-col justify-between bg-[#FCFBF8]">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                        Full Upfront Cost
                      </p>
                      <p className="mt-1 font-serif text-2xl font-medium text-[#1C201D]">
                        {formatINR(initialAmount)}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#5E645D]">
                        Includes {formatINR(item.securityDeposit)} deposit +{" "}
                        {formatINR(item.maintenance)} maintenance
                      </p>
                    </div>

                    <Link
                      href={`/listings/${item.id}`}
                      className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
                    >
                      View breakdown
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
