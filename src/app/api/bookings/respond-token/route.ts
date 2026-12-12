import { NextResponse } from "next/server";
import { BookingRuleError, respondToBookingByToken } from "@/lib/bookings";
import { sendBookingDecisionEmailToTenant } from "@/lib/email";
import { withDbRetry } from "@/lib/prisma";
import { respondByTokenSchema } from "@/lib/validations/booking";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = respondByTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid response token" },
        { status: 400 }
      );
    }

    const result = await withDbRetry(() =>
      respondToBookingByToken({
        token: parsed.data.token,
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
      listingTitle: result.listing.title,
      tenantName: result.tenant.name,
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
    console.error("Token respond booking error:", error);
    return NextResponse.json(
      { error: "Could not process booking link" },
      { status: 500 }
    );
  }
}
