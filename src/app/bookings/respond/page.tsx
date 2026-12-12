import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { TokenRespondClient } from "@/components/TokenRespondClient";
import { expireStaleBookings, isBookingExpired } from "@/lib/bookings";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function RespondBookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";
  const action =
    params.action === "decline"
      ? "decline"
      : params.action === "confirm"
        ? "confirm"
        : null;

  if (!token || !action) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
        <Navbar />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
          <div className="w-full rounded-3xl border border-[#E4DDD0] bg-white p-8 text-center">
            <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
              Invalid booking link
            </h1>
            <p className="mt-2 text-sm text-[#5E645D]">
              This booking response link is missing required details.
            </p>
            <Link
              href="/dashboard/owner"
              className="mt-6 inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4]"
            >
              Go to Owner Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  await expireStaleBookings();

  const booking = await prisma.booking.findFirst({
    where:
      action === "confirm" ? { confirmToken: token } : { declineToken: token },
    include: {
      listing: { select: { title: true } },
      tenant: { select: { name: true } },
    },
  });

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#E4DDD0] bg-white p-8 sm:p-10 shadow-[0_14px_40px_-15px_rgba(25,59,50,0.12)]">
          {!booking ? (
            <div className="text-center space-y-4">
              <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
                Booking request not found
              </h1>
              <p className="text-sm text-[#5E645D]">
                This link may be invalid or expired.
              </p>
              <Link
                href="/dashboard/owner"
                className="inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4]"
              >
                Open Owner Dashboard
              </Link>
            </div>
          ) : booking.tokenUsedAt || booking.status !== "PENDING" ? (
            <div className="text-center space-y-4">
              <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
                Link already used
              </h1>
              <p className="text-sm text-[#5E645D]">
                This booking request for{" "}
                <strong>{booking.listing.title}</strong> is already marked{" "}
                <strong>{booking.status.toLowerCase()}</strong>.
              </p>
              <Link
                href="/dashboard/owner"
                className="inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4]"
              >
                Open Owner Dashboard
              </Link>
            </div>
          ) : isBookingExpired(booking.expiresAt) ? (
            <div className="text-center space-y-4">
              <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
                Booking request expired
              </h1>
              <p className="text-sm text-[#5E645D]">
                This request expired after 24 hours without a response.
              </p>
              <Link
                href="/dashboard/owner"
                className="inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4]"
              >
                Open Owner Dashboard
              </Link>
            </div>
          ) : (
            <TokenRespondClient
              token={token}
              action={action}
              listingTitle={booking.listing.title}
              tenantName={booking.tenant.name}
            />
          )}
        </div>
      </main>
    </div>
  );
}
