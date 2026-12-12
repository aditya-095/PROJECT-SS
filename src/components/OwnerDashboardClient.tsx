"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { ListingPhoto } from "@/components/ListingPhoto";
import {
  formatINR,
  formatRelativeConfirmation,
  FURNISHING_LABELS,
  GENDER_LABELS,
  getInitialMoveInAmount,
  HOUSE_CATEGORY_LABELS,
  isListingStale,
  LISTING_STATUS_LABELS,
  LISTING_TYPE_LABELS,
} from "@/lib/listings";

export interface OwnerListingItem {
  id: string;
  title: string;
  listingType: "WHOLE_HOUSE" | "HOSTEL_BED";
  houseCategory: "ONE_BHK" | "TWO_BHK" | "STUDIO" | "SINGLE_ROOM" | "PG_HOSTEL";
  gender: "BOYS" | "GIRLS" | null;
  city: string;
  locality: string;
  monthlyRent: number;
  securityDeposit: number;
  maintenance: number;
  furnishing: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  bedCount: number;
  photos: string[];
  status: "AVAILABLE" | "RENTED" | "HIDDEN";
  lastConfirmedAt: string;
  pendingBookingsCount: number;
}

export interface OwnerBookingItem {
  id: string;
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "EXPIRED";
  message: string | null;
  expiresAt: string;
  createdAt: string;
  listing: {
    id: string;
    title: string;
    locality: string;
    city: string;
    listingType: "WHOLE_HOUSE" | "HOSTEL_BED";
    monthlyRent: number;
  };
  tenant: {
    id: string;
    name: string;
    gender: "BOYS" | "GIRLS" | null;
    phone: string | null;
    whatsapp: string | null;
  };
}

function formatWhatsappLink(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

export function OwnerDashboardClient({
  initialListings,
  initialBookings,
}: {
  initialListings: OwnerListingItem[];
  initialBookings: OwnerBookingItem[];
}) {
  const router = useRouter();
  const [listings, setListings] = useState<OwnerListingItem[]>(initialListings);
  const [bookings, setBookings] = useState<OwnerBookingItem[]>(initialBookings);
  const [propertyQuery, setPropertyQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "AVAILABLE" | "RENTED" | "HIDDEN" | "STALE"
  >("ALL");
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "WHOLE_HOUSE" | "HOSTEL_BED"
  >("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeCount = listings.filter(
    (l) =>
      l.status === "AVAILABLE" &&
      !isListingStale(l.lastConfirmedAt) &&
      l.bedCount > 0
  ).length;
  const staleCount = listings.filter(
    (l) => l.status === "AVAILABLE" && isListingStale(l.lastConfirmedAt)
  ).length;
  const pendingRequests = bookings.filter((b) => b.status === "PENDING");

  const normalizedQuery = propertyQuery.trim().toLowerCase();
  const filteredListings = listings.filter((item) => {
    if (normalizedQuery) {
      const haystack = `${item.title} ${item.city} ${item.locality}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    if (typeFilter !== "ALL" && item.listingType !== typeFilter) {
      return false;
    }
    if (statusFilter === "STALE") {
      return (
        item.status === "AVAILABLE" && isListingStale(item.lastConfirmedAt)
      );
    }
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    return true;
  });

  async function confirmAvailability(id: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/listings/${id}/confirm-availability`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Could not confirm availability",
        });
        return;
      }

      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: data.listing.status,
                lastConfirmedAt: data.listing.lastConfirmedAt,
              }
            : item
        )
      );
      setFeedback({
        type: "success",
        text: "Availability confirmed for another 15 days.",
      });
    } catch {
      setFeedback({ type: "error", text: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleVisibility(item: OwnerListingItem) {
    const nextStatus = item.status === "AVAILABLE" ? "HIDDEN" : "AVAILABLE";
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Could not update listing status",
        });
        return;
      }

      setListings((prev) =>
        prev.map((l) =>
          l.id === item.id ? { ...l, status: data.listing.status } : l
        )
      );
    } catch {
      setFeedback({ type: "error", text: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleBookingDecision(
    bookingId: string,
    action: "confirm" | "decline"
  ) {
    setBusyId(bookingId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Could not process booking request",
        });
        return;
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: data.decision,
                tenant: {
                  ...b.tenant,
                  phone: data.tenantContact?.phone ?? null,
                  whatsapp: data.tenantContact?.whatsapp ?? null,
                },
              }
            : b
        )
      );

      setFeedback({
        type: "success",
        text:
          data.decision === "CONFIRMED"
            ? "Booking confirmed! Tenant contact details are now unlocked and listing availability has been updated."
            : "Booking request declined.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-10">
      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Total Listings
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
            {listings.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Live in Search
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium text-[#193B32]">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Pending Requests
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium text-[#8C6A2E]">
            {pendingRequests.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Needs 15-Day Check
          </p>
          <p
            className={`mt-1.5 font-serif text-3xl font-medium ${
              staleCount > 0 ? "text-[#A94E35]" : "text-[#1C201D]"
            }`}
          >
            {staleCount}
          </p>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[#CDE0D5] bg-[#E6EFE9] text-[#193B32]"
              : "border-[#E8C5BA] bg-[#F8EAE5] text-[#8F3D26]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Incoming Booking Requests Section */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
            Incoming Booking Requests
          </h2>
          <p className="mt-0.5 text-xs text-[#5E645D]">
            Confirm or decline within 24 hours. Phone and WhatsApp numbers are
            shared only upon confirmation.
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DDD0] bg-white p-7 text-center text-sm text-[#5E645D]">
            No booking requests received yet. When tenants request one of your
            listings, it appears here and in your email.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => {
              const isPending = booking.status === "PENDING";
              const isConfirmed = booking.status === "CONFIRMED";
              const isBusy = busyId === booking.id;

              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-[#E4DDD0] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isConfirmed
                              ? "bg-[#E6EFE9] text-[#193B32]"
                              : isPending
                                ? "bg-[#F4ECDB] text-[#8C6A2E]"
                                : booking.status === "DECLINED"
                                  ? "bg-[#F8EAE5] text-[#8F3D26]"
                                  : "bg-[#EFEAE0] text-[#5E645D]"
                          }`}
                        >
                          {isConfirmed ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : isPending ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {booking.status}
                        </span>

                        <span className="text-xs font-semibold text-[#1C201D]">
                          {booking.tenant.name}
                        </span>
                        {booking.tenant.gender ? (
                          <span className="rounded-full bg-[#FAF8F4] border border-[#E4DDD0] px-2 py-0.5 text-[10px] text-[#5E645D]">
                            {GENDER_LABELS[booking.tenant.gender]}
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1.5 text-sm font-medium text-[#1C201D]">
                        Requested:{" "}
                        <Link
                          href={`/listings/${booking.listing.id}`}
                          className="text-[#193B32] hover:underline"
                        >
                          {booking.listing.title}
                        </Link>{" "}
                        <span className="text-xs font-normal text-[#5E645D]">
                          ({booking.listing.locality}, {booking.listing.city} ·{" "}
                          {formatINR(booking.listing.monthlyRent)}/mo)
                        </span>
                      </p>

                      {booking.message ? (
                        <p className="mt-2 rounded-xl bg-[#FAF8F4] border border-[#EFEAE0] px-3 py-2 text-xs text-[#5E645D]">
                          &ldquo;{booking.message}&rdquo;
                        </p>
                      ) : null}
                    </div>

                    {isPending ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleBookingDecision(booking.id, "confirm")
                          }
                          className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? "Saving..." : "Confirm booking"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleBookingDecision(booking.id, "decline")
                          }
                          className="rounded-full border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-2 text-xs font-semibold text-[#8F3D26] hover:bg-[#f2dcd4] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          Decline
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {isConfirmed && booking.tenant.phone ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CDE0D5] bg-[#EEF4F0] px-4 py-3">
                      <p className="text-xs font-semibold text-[#193B32]">
                        Tenant Contact Unlocked ({booking.tenant.name})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`tel:${booking.tenant.phone}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#193B32] px-3.5 py-1.5 text-xs font-semibold text-[#193B32]"
                        >
                          <Phone className="h-3 w-3" />
                          {booking.tenant.phone}
                        </a>
                        {booking.tenant.whatsapp ? (
                          <a
                            href={formatWhatsappLink(booking.tenant.whatsapp)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F4]"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp ({booking.tenant.whatsapp})
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Listings Header & Owner Search */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
              Your Properties
            </h2>
            {listings.length > 0 ? (
              <p className="mt-0.5 text-xs text-[#5E645D]">
                Showing {filteredListings.length} of {listings.length}{" "}
                {listings.length === 1 ? "property" : "properties"}
              </p>
            ) : null}
          </div>
          <Link
            href="/listings/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add new listing
          </Link>
        </div>

        {listings.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E4DDD0] bg-white p-4 sm:grid-cols-12">
            <label className="relative sm:col-span-6 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767B73]" />
              <input
                type="search"
                value={propertyQuery}
                onChange={(e) => setPropertyQuery(e.target.value)}
                placeholder="Search your properties by title, city, or locality..."
                className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] pl-10 pr-3.5 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
              />
            </label>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as
                    | "ALL"
                    | "AVAILABLE"
                    | "RENTED"
                    | "HIDDEN"
                    | "STALE"
                )
              }
              className="sm:col-span-3 rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32]"
            >
              <option value="ALL">All statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="RENTED">Rented</option>
              <option value="HIDDEN">Hidden</option>
              <option value="STALE">Needs 15-day check</option>
            </select>

            <select
              aria-label="Filter by property type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(
                  e.target.value as "ALL" | "WHOLE_HOUSE" | "HOSTEL_BED"
                )
              }
              className="sm:col-span-3 rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1C201D] outline-none focus:border-[#193B32]"
            >
              <option value="ALL">All types</option>
              <option value="WHOLE_HOUSE">Whole house</option>
              <option value="HOSTEL_BED">Hostel bed</option>
            </select>
          </div>
        ) : null}

        {listings.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DDD0] bg-white p-10 text-center">
            <h3 className="font-serif text-2xl font-medium text-[#1C201D]">
              No properties listed yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5E645D]">
              Publish your first whole house or hostel bed in under two minutes
              with clear upfront rent, deposit, and maintenance.
            </p>
            <Link
              href="/listings/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create your first listing
            </Link>
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DDD0] bg-white p-8 text-center">
            <p className="font-serif text-xl font-medium text-[#1C201D]">
              No matching properties found
            </p>
            <p className="mt-1 text-xs text-[#5E645D]">
              Try clearing your search keyword or status filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setPropertyQuery("");
                setStatusFilter("ALL");
                setTypeFilter("ALL");
              }}
              className="mt-4 rounded-full border border-[#193B32] px-4 py-1.5 text-xs font-semibold text-[#193B32] hover:bg-[#E6EFE9] cursor-pointer"
            >
              Reset property filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredListings.map((item) => {
              const stale = isListingStale(item.lastConfirmedAt);
              const confirmationLabel = formatRelativeConfirmation(
                item.lastConfirmedAt
              );
              const initialAmount = getInitialMoveInAmount(item);
              const isBusy = busyId === item.id;

              return (
                <article
                  key={item.id}
                  className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E4DDD0] bg-white md:grid-cols-12"
                >
                  <div className="md:col-span-3 bg-[#DCD6CA]">
                    <ListingPhoto
                      src={item.photos[0]}
                      alt={item.title}
                      listingId={item.id}
                      className="h-full w-full object-cover min-h-[160px]"
                    />
                  </div>

                  <div className="p-5 md:col-span-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#EFEAE0]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            item.status === "AVAILABLE"
                              ? "bg-[#E6EFE9] text-[#193B32]"
                              : item.status === "RENTED"
                                ? "bg-[#F4ECDB] text-[#8C6A2E]"
                                : "bg-[#EFEAE0] text-[#5E645D]"
                          }`}
                        >
                          {LISTING_STATUS_LABELS[item.status]}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            stale
                              ? "bg-[#F8EAE5] text-[#8F3D26]"
                              : "bg-[#F1ECE2] text-[#5E645D]"
                          }`}
                        >
                          {confirmationLabel}
                        </span>

                        {item.gender ? (
                          <span className="rounded-full bg-[#FAF8F4] border border-[#E4DDD0] px-2.5 py-0.5 text-[11px] text-[#5E645D]">
                            {GENDER_LABELS[item.gender]}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-2.5 font-serif text-2xl font-medium text-[#1C201D]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#5E645D]">
                        {item.locality}, {item.city} ·{" "}
                        {LISTING_TYPE_LABELS[item.listingType]} ·{" "}
                        {HOUSE_CATEGORY_LABELS[item.houseCategory]} ·{" "}
                        {FURNISHING_LABELS[item.furnishing]}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#5E645D]">
                      <span>
                        Rent:{" "}
                        <strong className="text-[#1C201D]">
                          {formatINR(item.monthlyRent)}/mo
                        </strong>
                      </span>
                      <span>
                        Initial:{" "}
                        <strong className="text-[#1C201D]">
                          {formatINR(initialAmount)}
                        </strong>
                      </span>
                      {item.listingType === "HOSTEL_BED" ? (
                        <span>
                          Beds left:{" "}
                          <strong className="text-[#193B32]">
                            {item.bedCount}
                          </strong>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="p-5 md:col-span-3 flex flex-col justify-between gap-3 bg-[#FCFBF8]">
                    <div className="text-xs text-[#5E645D]">
                      {stale && item.status === "AVAILABLE" ? (
                        <p className="font-medium text-[#8F3D26]">
                          Hidden from search because availability was not
                          confirmed in the last 15 days.
                        </p>
                      ) : (
                        <p>
                          Pending requests:{" "}
                          <strong className="text-[#1C201D]">
                            {item.pendingBookingsCount}
                          </strong>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {item.status !== "RENTED" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => confirmAvailability(item.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#193B32] px-3.5 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {stale ? (
                            <RefreshCw className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {isBusy ? "Updating..." : "Confirm availability"}
                        </button>
                      ) : null}

                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/listings/${item.id}/edit`}
                          className="inline-flex items-center justify-center gap-1 rounded-full border border-[#DDD5C7] bg-white px-3 py-1.5 text-xs font-medium text-[#1C201D] hover:border-[#193B32] transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </Link>

                        {item.status !== "RENTED" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => toggleVisibility(item)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#DDD5C7] bg-white px-3 py-1.5 text-xs font-medium text-[#5E645D] hover:text-[#1C201D] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {item.status === "AVAILABLE" ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Hide
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                Show
                              </>
                            )}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
