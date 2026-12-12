import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { BookingRuleError, createBookingRequest } from "@/lib/bookings";
import { sendBookingRequestEmailToOwner } from "@/lib/email";
import { withDbRetry } from "@/lib/prisma";
import { createBookingSchema } from "@/lib/validations/booking";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to send a booking request" },
      { status: 401 }
    );
  }
  if (session.role !== "TENANT") {
    return NextResponse.json(
      { error: "Only tenant accounts can send booking requests" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid booking request" },
        { status: 400 }
      );
    }

    const booking = await withDbRetry(() =>
      createBookingRequest({
        tenantId: session.userId,
        listingId: parsed.data.listingId,
        message: parsed.data.message,
      })
    );

    const emailResult = await sendBookingRequestEmailToOwner({
      ownerEmail: booking.listing.owner.email,
      ownerName: booking.listing.owner.name,
      tenantName: booking.tenant.name,
      listingTitle: booking.listing.title,
      locality: booking.listing.locality,
      city: booking.listing.city,
      monthlyRent: booking.listing.monthlyRent,
      message: booking.message,
      confirmToken: booking.confirmToken,
      declineToken: booking.declineToken,
      expiresAt: booking.expiresAt,
    });

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          status: booking.status,
          listingId: booking.listingId,
          expiresAt: booking.expiresAt,
          createdAt: booking.createdAt,
        },
        emailMode: emailResult.mode,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof BookingRuleError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Create booking error:", error);
    return NextResponse.json(
      { error: "Could not send booking request. Please try again." },
      { status: 500 }
    );
  }
}
