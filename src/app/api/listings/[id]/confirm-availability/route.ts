import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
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
    const existing = await prisma.listing.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true, bedCount: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (existing.ownerId !== session.userId) {
      return NextResponse.json(
        { error: "You can only confirm availability for your own listings" },
        { status: 403 }
      );
    }

    if (existing.status === "RENTED") {
      return NextResponse.json(
        {
          error:
            "This listing is marked Rented. Edit the listing to reopen it before confirming availability.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        lastConfirmedAt: new Date(),
        status: existing.bedCount > 0 ? "AVAILABLE" : existing.status,
      },
    });

    return NextResponse.json({ listing: updated });
  } catch (error) {
    console.error("Confirm availability error:", error);
    return NextResponse.json(
      { error: "Could not confirm availability" },
      { status: 500 }
    );
  }
}
