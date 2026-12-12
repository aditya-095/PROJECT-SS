import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BookingRequestForm } from "@/components/BookingRequestForm";
import { ListingGallery } from "@/components/ListingGallery";
import { getSessionUser } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/bookings";
import {
  formatINR,
  formatRelativeConfirmation,
  FURNISHING_LABELS,
  GENDER_LABELS,
  getInitialMoveInAmount,
  HOUSE_CATEGORY_LABELS,
  isListingStale,
  LISTING_TYPE_LABELS,
} from "@/lib/listings";
import { prisma, withDbRetry } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSessionUser();

  const listing = await withDbRetry(() =>
    prisma.listing.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })
  );

  if (!listing) {
    notFound();
  }

  const isOwner = session?.userId === listing.ownerId;
  const stale = isListingStale(listing.lastConfirmedAt);
  const isPubliclyAvailable =
    listing.status === "AVAILABLE" && listing.bedCount > 0 && !stale;

  if (!isPubliclyAvailable && !isOwner) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
        <Navbar active="search" />
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
          <div className="w-full rounded-3xl border border-[#E4DDD0] bg-white p-10 text-center">
            <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
              This listing is no longer available
            </h1>
            <p className="mt-2 text-sm text-[#5E645D]">
              It may have been rented, paused by the owner, or hidden because it
              was not confirmed within the last 15 days.
            </p>
            <Link
              href="/search"
              className="mt-6 inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
            >
              Browse available homes
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const initialAmount = getInitialMoveInAmount(listing);
  const confirmedRelative = formatRelativeConfirmation(listing.lastConfirmedAt);
  const confirmedDateText = listing.lastConfirmedAt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const genderMismatch =
    session?.role === "TENANT" &&
    listing.gender !== null &&
    session.gender !== null &&
    session.gender !== listing.gender;

  let hasActiveBooking = false;
  if (session?.role === "TENANT") {
    await expireStaleBookings();
    const existingPending = await prisma.booking.findFirst({
      where: {
        tenantId: session.userId,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    hasActiveBooking = Boolean(existingPending);
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="search" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/search"
            className="text-sm font-medium text-[#193B32] hover:underline"
          >
            &larr; Back to search results
          </Link>

          {isOwner ? (
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[#F4ECDB] px-3 py-1 text-xs font-medium text-[#8C6A2E]">
                Owner preview
              </span>
              <Link
                href={`/listings/${listing.id}/edit`}
                className="rounded-full border border-[#193B32] px-4 py-1.5 text-xs font-semibold text-[#193B32] hover:bg-[#E6EFE9]"
              >
                Edit listing
              </Link>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Gallery + Details */}
          <div className="lg:col-span-7 space-y-6">
            <ListingGallery
              photos={listing.photos}
              title={listing.title}
              listingId={listing.id}
            />

            <section className="rounded-3xl border border-[#E4DDD0] bg-white p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6EFE9] px-3 py-1 text-xs font-medium text-[#193B32]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {confirmedRelative} ({confirmedDateText})
                </span>
                {listing.gender ? (
                  <span className="rounded-full bg-[#F1ECE2] px-3 py-1 text-xs font-medium text-[#5E645D]">
                    {GENDER_LABELS[listing.gender]} only
                  </span>
                ) : null}
                <span className="rounded-full border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#5E645D]">
                  {LISTING_TYPE_LABELS[listing.listingType]}
                </span>
                {listing.listingType === "HOSTEL_BED" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4ECDB] px-3 py-1 text-xs font-medium text-[#8C6A2E]">
                    <BedDouble className="h-3.5 w-3.5" />
                    {listing.bedCount}{" "}
                    {listing.bedCount === 1 ? "bed left" : "beds left"}
                  </span>
                ) : null}
              </div>

              <div>
                <h1 className="font-serif text-3xl font-medium text-[#1C201D] sm:text-4xl">
                  {listing.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-[#5E645D]">
                  <MapPin className="h-4 w-4 text-[#193B32]" />
                  <span>
                    {listing.locality}, {listing.city}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-[#EFEAE0] py-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                    Category
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C201D]">
                    {HOUSE_CATEGORY_LABELS[listing.houseCategory]}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                    Furnishing
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C201D]">
                    {FURNISHING_LABELS[listing.furnishing]}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                    Rooms
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C201D]">
                    {listing.bedrooms} bed · {listing.bathrooms} bath
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
                    Floor
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C201D]">
                    {listing.floorInfo || "Standard"}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  About this place
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#5E645D]">
                  {listing.description?.trim() ||
                    "Listed directly by the property owner with verified availability and transparent upfront pricing."}
                </p>
              </div>
            </section>
          </div>

          {/* Right Column: Full Cost Breakdown + Booking Box */}
          <div className="lg:col-span-5 space-y-6">
            {/* Full Cost Breakdown Card */}
            <section className="rounded-3xl border border-[#E4DDD0] bg-white p-6 sm:p-7 shadow-[0_12px_32px_-16px_rgba(25,59,50,0.12)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#767B73]">
                Honest Cost Breakdown
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-serif text-4xl font-medium text-[#1C201D]">
                  {formatINR(listing.monthlyRent)}
                </span>
                <span className="text-sm text-[#5E645D]">
                  / {listing.listingType === "HOSTEL_BED" ? "bed per month" : "month"}
                </span>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#EFEAE0] pt-5 text-sm">
                <div className="flex items-center justify-between text-[#5E645D]">
                  <span>First month rent</span>
                  <span className="font-medium text-[#1C201D]">
                    {formatINR(listing.monthlyRent)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#5E645D]">
                  <span>Security deposit</span>
                  <span className="font-medium text-[#1C201D]">
                    {formatINR(listing.securityDeposit)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#5E645D]">
                  <span>Monthly maintenance</span>
                  <span className="font-medium text-[#1C201D]">
                    {formatINR(listing.maintenance)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-[#E4DDD0] pt-3.5">
                  <div>
                    <p className="font-semibold text-[#193B32]">
                      Total initial move-in cost
                    </p>
                    <p className="text-[11px] text-[#767B73]">
                      Paid directly to owner by UPI or cash
                    </p>
                  </div>
                  <span className="font-serif text-2xl font-medium text-[#193B32]">
                    {formatINR(initialAmount)}
                  </span>
                </div>
              </div>

              {/* Owner Contact Privacy Box */}
              <div className="mt-6 rounded-2xl border border-[#E4DDD0] bg-[#FAF8F4] p-4">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#193B32]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C201D]">
                      Owner: {listing.owner.name}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E645D]">
                      Phone and WhatsApp details stay private and are shared
                      automatically once your booking request is confirmed.
                    </p>
                  </div>
                </div>
              </div>

              {/* Booking Action Area (Wired in Phase 4) */}
              <div className="mt-6 space-y-3">
                {!session ? (
                  <Link
                    href={`/login?next=/listings/${listing.id}`}
                    className="block w-full rounded-full bg-[#193B32] py-3 text-center text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
                  >
                    Sign in as tenant to request booking
                  </Link>
                ) : session.role === "OWNER" ? (
                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F1ECE2] px-4 py-3 text-xs text-[#5E645D]">
                    You are signed in as an Owner. Only Tenant accounts can send
                    booking requests.
                  </div>
                ) : genderMismatch && listing.gender ? (
                  <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-xs text-[#8F3D26]">
                    This listing is restricted to{" "}
                    <strong>{GENDER_LABELS[listing.gender]}</strong> tenants and
                    cannot be booked with your account profile.
                  </div>
                ) : (
                  <BookingRequestForm
                    listingId={listing.id}
                    hasActiveBooking={hasActiveBooking}
                  />
                )}

                <div className="flex items-center justify-between pt-2 text-[11px] text-[#767B73]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#193B32]" />
                    Zero brokerage
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarCheck className="h-3.5 w-3.5 text-[#193B32]" />
                    24h owner response window
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
