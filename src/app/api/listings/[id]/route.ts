import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isListingStale } from "@/lib/listings";
import { prisma } from "@/lib/prisma";
import { updateListingSchema } from "@/lib/validations/listing";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getSessionUser();

  try {
    const listing = await prisma.listing.findUnique({
      where: { id },
      select: {
        id: true,
        ownerId: true,
        title: true,
        description: true,
        listingType: true,
        houseCategory: true,
        gender: true,
        city: true,
        locality: true,
        monthlyRent: true,
        securityDeposit: true,
        maintenance: true,
        furnishing: true,
        bedrooms: true,
        bathrooms: true,
        floorInfo: true,
        bedCount: true,
        photos: true,
        status: true,
        lastConfirmedAt: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const isOwner = session?.userId === listing.ownerId;
    if (
      !isOwner &&
      (listing.status !== "AVAILABLE" ||
        listing.bedCount < 1 ||
        isListingStale(listing.lastConfirmedAt))
    ) {
      return NextResponse.json(
        { error: "Listing is no longer available" },
        { status: 404 }
      );
    }

    return NextResponse.json({ listing });
  } catch (error) {
    console.error("Fetch listing error:", error);
    return NextResponse.json(
      { error: "Could not load listing" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
    const existing = await prisma.listing.findUnique({
      where: { id },
      select: { id: true, ownerId: true, listingType: true, bedCount: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (existing.ownerId !== session.userId) {
      return NextResponse.json(
        { error: "You can only edit your own listings" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = updateListingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid listing updates",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const nextType = data.listingType ?? existing.listingType;
    const nextBedCount =
      nextType === "WHOLE_HOUSE"
        ? 1
        : (data.bedCount ?? Math.max(1, existing.bedCount));

    if (data.status === "AVAILABLE" && nextType === "HOSTEL_BED" && nextBedCount < 1) {
      return NextResponse.json(
        { error: "Set at least 1 bed before marking listing available" },
        { status: 400 }
      );
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined
          ? { description: data.description || null }
          : {}),
        ...(data.listingType !== undefined
          ? { listingType: data.listingType }
          : {}),
        ...(data.houseCategory !== undefined
          ? { houseCategory: data.houseCategory }
          : {}),
        ...(data.gender !== undefined ? { gender: data.gender } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.locality !== undefined ? { locality: data.locality } : {}),
        ...(data.monthlyRent !== undefined
          ? { monthlyRent: data.monthlyRent }
          : {}),
        ...(data.securityDeposit !== undefined
          ? { securityDeposit: data.securityDeposit }
          : {}),
        ...(data.maintenance !== undefined
          ? { maintenance: data.maintenance }
          : {}),
        ...(data.furnishing !== undefined
          ? { furnishing: data.furnishing }
          : {}),
        ...(data.bedrooms !== undefined ? { bedrooms: data.bedrooms } : {}),
        ...(data.bathrooms !== undefined ? { bathrooms: data.bathrooms } : {}),
        ...(data.floorInfo !== undefined
          ? { floorInfo: data.floorInfo || null }
          : {}),
        ...(data.photos !== undefined ? { photos: data.photos } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        bedCount: nextBedCount,
      },
    });

    return NextResponse.json({ listing: updated });
  } catch (error) {
    console.error("Update listing error:", error);
    return NextResponse.json(
      { error: "Could not update listing" },
      { status: 500 }
    );
  }
}
