import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { BookingRuleError, respondToBookingByOwner } from "@/lib/bookings";
import { sendBookingDecisionEmailToTenant } from "@/lib/email";
import { withDbRetry } from "@/lib/prisma";
import { respondBookingSchema } from "@/lib/validations/booking";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "OWNER") {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = respondBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid action" },
        { status: 400 }
      );
    }

    const result = await withDbRetry(() =>
      respondToBookingByOwner({
        bookingId: id,
        ownerId: session.userId,
        action: parsed.data.action,
      })
    );

    await sendBookingDecisionEmailToTenant({
      tenantEmail: result.tenant.email,
      tenantName: result.tenant.name,
      listingTitle: result.listing.title,
      locality: result.listing.locality,
      city: result.listing.city,
      decision: result.decision,
      ownerName: result.listing.owner.name,
      ownerPhone:
        result.decision === "CONFIRMED" ? result.listing.owner.phone : undefined,
      ownerWhatsapp:
        result.decision === "CONFIRMED"
          ? result.listing.owner.whatsapp
          : undefined,
    });

    return NextResponse.json({
      decision: result.decision,
      bookingId: result.bookingId,
      tenantContact:
        result.decision === "CONFIRMED"
          ? { phone: result.tenant.phone, whatsapp: result.tenant.whatsapp }
          : null,
    });
  } catch (error) {
    if (error instanceof BookingRuleError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Owner respond booking error:", error);
    return NextResponse.json(
      { error: "Could not process booking response" },
      { status: 500 }
    );
  }
}
