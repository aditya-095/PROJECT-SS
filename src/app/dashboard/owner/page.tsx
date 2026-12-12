import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import {
  OwnerDashboardClient,
  type OwnerBookingItem,
  type OwnerListingItem,
} from "@/components/OwnerDashboardClient";
import { getSessionUser } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/bookings";
import { prisma, withDbRetry } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER") redirect("/dashboard/tenant");

  await withDbRetry(() => expireStaleBookings());

  const [listings, rawBookings] = await withDbRetry(() =>
    Promise.all([
      prisma.listing.findMany({
        where: { ownerId: user.userId },
        orderBy: { updatedAt: "desc" },
        include: {
          _count: {
            select: {
              bookings: {
                where: { status: "PENDING" },
              },
            },
          },
        },
      }),
      prisma.booking.findMany({
        where: { listing: { ownerId: user.userId } },
        orderBy: { createdAt: "desc" },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
              locality: true,
              city: true,
              listingType: true,
              monthlyRent: true,
            },
          },
          tenant: {
            select: {
              id: true,
              name: true,
              gender: true,
              phone: true,
              whatsapp: true,
            },
          },
        },
      }),
    ])
  );

  const serializedListings: OwnerListingItem[] = listings.map((l) => ({
    id: l.id,
    title: l.title,
    listingType: l.listingType,
    houseCategory: l.houseCategory,
    gender: l.gender,
    city: l.city,
    locality: l.locality,
    monthlyRent: l.monthlyRent,
    securityDeposit: l.securityDeposit,
    maintenance: l.maintenance,
    furnishing: l.furnishing,
    bedCount: l.bedCount,
    photos: l.photos,
    status: l.status,
    lastConfirmedAt: l.lastConfirmedAt.toISOString(),
    pendingBookingsCount: l._count.bookings,
  }));

  const serializedBookings: OwnerBookingItem[] = rawBookings.map((b) => ({
    id: b.id,
    status: b.status,
    message: b.message,
    expiresAt: b.expiresAt.toISOString(),
    createdAt: b.createdAt.toISOString(),
    listing: b.listing,
    tenant: {
      id: b.tenant.id,
      name: b.tenant.name,
      gender: b.tenant.gender,
      phone: b.status === "CONFIRMED" ? b.tenant.phone : null,
      whatsapp: b.status === "CONFIRMED" ? b.tenant.whatsapp : null,
    },
  }));

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="dashboard" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
              Owner Dashboard
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-[#5E645D]">
              Respond to booking requests within 24 hours and confirm
              availability every 15 days.
            </p>
          </div>
          <Link
            href="/listings/new"
            className="rounded-full bg-[#193B32] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
          >
            + List a property
          </Link>
        </div>

        <OwnerDashboardClient
          initialListings={serializedListings}
          initialBookings={serializedBookings}
        />
      </main>
    </div>
  );
}
