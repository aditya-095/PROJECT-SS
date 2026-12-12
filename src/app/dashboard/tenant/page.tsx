import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/bookings";
import {
  formatINR,
  GENDER_LABELS,
  getInitialMoveInAmount,
  HOUSE_CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
} from "@/lib/listings";
import { prisma, withDbRetry } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function formatWhatsappLink(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

export default async function TenantDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "TENANT") redirect("/dashboard/owner");

  await withDbRetry(() => expireStaleBookings());

  const bookings = await withDbRetry(() =>
    prisma.booking.findMany({
      where: { tenantId: user.userId },
    orderBy: { createdAt: "desc" },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          city: true,
          locality: true,
          listingType: true,
          houseCategory: true,
          gender: true,
          monthlyRent: true,
          securityDeposit: true,
          maintenance: true,
          owner: {
            select: {
              name: true,
              phone: true,
              whatsapp: true,
            },
          },
        },
      },
    },
    })
  );

  const activePending = bookings.find((b) => b.status === "PENDING");

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="dashboard" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
              Tenant Dashboard
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-[#5E645D]">
              Account type: Tenant ·{" "}
              {user.gender === "GIRLS" ? "Girls listings" : "Boys listings"} ·{" "}
              {activePending
                ? "1 active booking request"
                : "Ready to send a booking request"}
            </p>
          </div>
          <Link
            href="/search"
            className="rounded-full bg-[#193B32] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
          >
            Browse available homes
          </Link>
        </div>

        {bookings.length === 0 ? (
          <section className="mt-8 rounded-2xl border border-[#E4DDD0] bg-white p-10 text-center">
            <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
              No booking requests yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5E645D]">
              You can hold one active booking request at a time. Once an owner
              confirms within 24 hours, their phone and WhatsApp details appear
              right here.
            </p>
            <Link
              href="/search"
              className="mt-5 inline-flex rounded-full border border-[#193B32] px-5 py-2 text-sm font-medium text-[#193B32] hover:bg-[#E6EFE9] transition-colors"
            >
              Search listings
            </Link>
          </section>
        ) : (
          <div className="mt-8 space-y-5">
            {bookings.map((booking) => {
              const isConfirmed = booking.status === "CONFIRMED";
              const isPending = booking.status === "PENDING";
              const initialCost = getInitialMoveInAmount(booking.listing);

              const badgeStyle = isConfirmed
                ? "bg-[#E6EFE9] text-[#193B32]"
                : isPending
                  ? "bg-[#F4ECDB] text-[#8C6A2E]"
                  : booking.status === "DECLINED"
                    ? "bg-[#F8EAE5] text-[#8F3D26]"
                    : "bg-[#EFEAE0] text-[#5E645D]";

              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-[#E4DDD0] bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${badgeStyle}`}
                        >
                          {isConfirmed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : isPending ? (
                            <Clock className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {booking.status === "PENDING"
                            ? "Pending owner response"
                            : booking.status === "CONFIRMED"
                              ? "Confirmed"
                              : booking.status === "DECLINED"
                                ? "Declined"
                                : "Expired (24h passed)"}
                        </span>

                        <span className="rounded-full bg-[#FAF8F4] border border-[#E4DDD0] px-2.5 py-0.5 text-[11px] text-[#5E645D]">
                          {LISTING_TYPE_LABELS[booking.listing.listingType]} ·{" "}
                          {HOUSE_CATEGORY_LABELS[booking.listing.houseCategory]}
                          {booking.listing.gender
                            ? ` · ${GENDER_LABELS[booking.listing.gender]}`
                            : ""}
                        </span>
                      </div>

                      <Link
                        href={`/listings/${booking.listing.id}`}
                        className="mt-3 block font-serif text-2xl font-medium text-[#1C201D] hover:text-[#193B32]"
                      >
                        {booking.listing.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#5E645D]">
                        {booking.listing.locality}, {booking.listing.city} · Rent{" "}
                        <strong className="text-[#1C201D]">
                          {formatINR(booking.listing.monthlyRent)}/mo
                        </strong>{" "}
                        · Initial total{" "}
                        <strong className="text-[#1C201D]">
                          {formatINR(initialCost)}
                        </strong>
                      </p>
                    </div>

                    <div className="text-right text-xs text-[#767B73]">
                      <p>
                        Requested{" "}
                        {booking.createdAt.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                      {isPending ? (
                        <p className="mt-1 font-medium text-[#8C6A2E]">
                          Expires{" "}
                          {booking.expiresAt.toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {booking.message ? (
                    <p className="mt-4 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-4 py-2.5 text-xs text-[#5E645D]">
                      Your note: &ldquo;{booking.message}&rdquo;
                    </p>
                  ) : null}

                  {isConfirmed ? (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#CDE0D5] bg-[#EEF4F0] p-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#193B32]">
                          Owner Contact Unlocked
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#1C201D]">
                          {booking.listing.owner.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#354E45]">
                          Pay rent and deposit directly via UPI or cash.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        <a
                          href={`tel:${booking.listing.owner.phone}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#193B32] px-4 py-2 text-xs font-semibold text-[#193B32] hover:bg-[#E6EFE9]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {booking.listing.owner.phone}
                        </a>
                        <a
                          href={formatWhatsappLink(booking.listing.owner.whatsapp)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp ({booking.listing.owner.whatsapp})
                        </a>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
