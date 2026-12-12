import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "OWNER") {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  try {
    const listings = await prisma.listing.findMany({
      where: { ownerId: session.userId },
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
    });

    return NextResponse.json({ listings });
  } catch (error) {
    console.error("Fetch owner listings error:", error);
    return NextResponse.json(
      { error: "Could not load your listings" },
      { status: 500 }
    );
  }
}
