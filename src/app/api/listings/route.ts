import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createListingSchema } from "@/lib/validations/listing";
import {
  buildListingOrderBy,
  buildListingWhereClause,
  parseSearchParams,
} from "@/lib/search";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const raw: Record<string, string | string[]> = {};
    for (const [key, value] of searchParams.entries()) {
      const existing = raw[key];
      if (existing === undefined) {
        raw[key] = value;
      } else if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        raw[key] = [existing, value];
      }
    }

    const filters = parseSearchParams(raw);
    const where = buildListingWhereClause(filters);
    const orderBy = buildListingOrderBy(filters.sort);

    const listings = await prisma.listing.findMany({
      where,
      orderBy,
      select: {
        id: true,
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
      },
    });

    return NextResponse.json({ listings, filters });
  } catch (error) {
    console.error("Search listings error:", error);
    return NextResponse.json(
      { error: "Could not search listings. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "OWNER") {
    return NextResponse.json(
      { error: "Only property owners can publish listings" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createListingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid listing details",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const listing = await prisma.listing.create({
      data: {
        ownerId: session.userId,
        title: data.title,
        description: data.description || null,
        listingType: data.listingType,
        houseCategory: data.houseCategory,
        gender: data.gender,
        city: data.city,
        locality: data.locality,
        monthlyRent: data.monthlyRent,
        securityDeposit: data.securityDeposit,
        maintenance: data.maintenance,
        furnishing: data.furnishing,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        floorInfo: data.floorInfo || null,
        bedCount: data.listingType === "WHOLE_HOUSE" ? 1 : data.bedCount,
        photos: data.photos,
        status: "AVAILABLE",
        lastConfirmedAt: new Date(),
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("Create listing error:", error);
    return NextResponse.json(
      { error: "Could not publish listing. Please try again." },
      { status: 500 }
    );
  }
}
