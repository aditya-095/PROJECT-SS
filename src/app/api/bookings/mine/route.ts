import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/bookings";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    await expireStaleBookings();

    if (session.role === "TENANT") {
      const rows = await prisma.booking.findMany({
        where: { tenantId: session.userId },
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
      });

      const bookings = rows.map((b) => ({
        id: b.id,
        status: b.status,
        message: b.message,
        expiresAt: b.expiresAt,
        respondedAt: b.respondedAt,
        createdAt: b.createdAt,
        listing: {
          id: b.listing.id,
          title: b.listing.title,
          city: b.listing.city,
          locality: b.listing.locality,
          listingType: b.listing.listingType,
          houseCategory: b.listing.houseCategory,
          gender: b.listing.gender,
          monthlyRent: b.listing.monthlyRent,
          securityDeposit: b.listing.securityDeposit,
          maintenance: b.listing.maintenance,
          ownerName: b.listing.owner.name,
          ownerPhone: b.status === "CONFIRMED" ? b.listing.owner.phone : null,
          ownerWhatsapp:
            b.status === "CONFIRMED" ? b.listing.owner.whatsapp : null,
        },
      }));

      return NextResponse.json({ bookings });
    }

    const rows = await prisma.booking.findMany({
      where: { listing: { ownerId: session.userId } },
      orderBy: { createdAt: "desc" },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            city: true,
            locality: true,
            listingType: true,
            bedCount: true,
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
    });

    const bookings = rows.map((b) => ({
      id: b.id,
      status: b.status,
      message: b.message,
      expiresAt: b.expiresAt,
      respondedAt: b.respondedAt,
      createdAt: b.createdAt,
      listing: b.listing,
      tenant: {
        id: b.tenant.id,
        name: b.tenant.name,
        gender: b.tenant.gender,
        phone: b.status === "CONFIRMED" ? b.tenant.phone : null,
        whatsapp: b.status === "CONFIRMED" ? b.tenant.whatsapp : null,
      },
    }));

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("Load bookings error:", error);
    return NextResponse.json(
      { error: "Could not load bookings" },
      { status: 500 }
    );
  }
}
