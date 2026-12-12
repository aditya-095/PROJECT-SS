import crypto from "crypto";
import type { Gender, PrismaClient } from "@prisma/client";
import { isListingStale } from "@/lib/listings";
import { prisma as defaultPrisma } from "@/lib/prisma";

export const BOOKING_EXPIRY_HOURS = 24;

export class BookingRuleError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "BookingRuleError";
    this.statusCode = statusCode;
  }
}

export function computeBookingExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + BOOKING_EXPIRY_HOURS * 60 * 60 * 1000);
}

export function isBookingExpired(
  expiresAt: Date | string,
  now: Date = new Date()
): boolean {
  const date = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  return date.getTime() <= now.getTime();
}

export function validateGenderCompatibility(
  tenantGender: Gender | null | undefined,
  listingGender: Gender | null | undefined
): void {
  if (!listingGender) {
    return;
  }
  if (!tenantGender) {
    throw new BookingRuleError(
      403,
      "Tenant gender profile is required before booking a listing."
    );
  }
  if (tenantGender !== listingGender) {
    throw new BookingRuleError(
      403,
      `This listing is restricted to ${
        listingGender === "BOYS" ? "Boys" : "Girls"
      } tenants.`
    );
  }
}

export async function expireStaleBookings(
  db: Pick<PrismaClient, "booking"> = defaultPrisma,
  now: Date = new Date()
): Promise<number> {
  const result = await db.booking.updateMany({
    where: {
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
    },
  });
  return result.count;
}

export async function createBookingRequest(
  params: {
    tenantId: string;
    listingId: string;
    message?: string | null;
    now?: Date;
  },
  db: PrismaClient = defaultPrisma
) {
  const now = params.now ?? new Date();
  const expiresAt = computeBookingExpiry(now);
  const confirmToken = crypto.randomBytes(24).toString("hex");
  const declineToken = crypto.randomBytes(24).toString("hex");

  return db.$transaction(
    async (tx) => {
      await tx.booking.updateMany({
        where: {
          status: "PENDING",
          expiresAt: { lte: now },
        },
        data: { status: "EXPIRED" },
      });

      const [tenant, activeBooking] = await Promise.all([
        tx.user.findUnique({
          where: { id: params.tenantId },
          select: {
            id: true,
            role: true,
            gender: true,
            name: true,
            email: true,
          },
        }),
        tx.booking.findFirst({
          where: {
            tenantId: params.tenantId,
            status: "PENDING",
            expiresAt: { gt: now },
          },
          select: { id: true },
        }),
      ]);

      if (!tenant || tenant.role !== "TENANT") {
        throw new BookingRuleError(
          403,
          "Only tenant accounts can send booking requests."
        );
      }

      if (activeBooking) {
        throw new BookingRuleError(
          409,
          "You already have an active booking request. Wait for the owner's response or 24-hour expiry before sending another."
        );
      }

    const listing = await tx.listing.findUnique({
      where: { id: params.listingId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!listing) {
      throw new BookingRuleError(404, "Listing not found.");
    }

    if (
      listing.status !== "AVAILABLE" ||
      listing.bedCount < 1 ||
      isListingStale(listing.lastConfirmedAt, now)
    ) {
      throw new BookingRuleError(
        409,
        "This listing is no longer available for booking."
      );
    }

    validateGenderCompatibility(tenant.gender, listing.gender);

    const booking = await tx.booking.create({
      data: {
        listingId: listing.id,
        tenantId: tenant.id,
        status: "PENDING",
        message: params.message?.trim() || null,
        confirmToken,
        declineToken,
        expiresAt,
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            city: true,
            locality: true,
            monthlyRent: true,
            owner: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        tenant: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return booking;
    },
    { maxWait: 15000, timeout: 30000 }
  );
}

async function resolveBookingDecision(
  params: {
    bookingId?: string;
    token?: string;
    ownerId?: string;
    action: "confirm" | "decline";
    now?: Date;
  },
  db: PrismaClient = defaultPrisma
) {
  const now = params.now ?? new Date();

  return db.$transaction(
    async (tx) => {
    const booking = await tx.booking.findFirst({
      where: params.token
        ? params.action === "confirm"
          ? { confirmToken: params.token }
          : { declineToken: params.token }
        : { id: params.bookingId },
      include: {
        listing: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                whatsapp: true,
              },
            },
          },
        },
        tenant: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            whatsapp: true,
          },
        },
      },
    });

    if (!booking) {
      throw new BookingRuleError(404, "Booking request not found or invalid link.");
    }

    if (params.ownerId && booking.listing.ownerId !== params.ownerId) {
      throw new BookingRuleError(
        403,
        "You can only respond to requests for your own listings."
      );
    }

    if (booking.tokenUsedAt || booking.status !== "PENDING") {
      throw new BookingRuleError(
        409,
        `This booking request has already been ${booking.status.toLowerCase()}.`
      );
    }

    if (isBookingExpired(booking.expiresAt, now)) {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: "EXPIRED" },
      });
      throw new BookingRuleError(
        410,
        "This booking request expired after 24 hours. The slot has been released."
      );
    }

    if (params.action === "decline") {
      const declined = await tx.booking.updateMany({
        where: { id: booking.id, status: "PENDING" },
        data: {
          status: "DECLINED",
          respondedAt: now,
          tokenUsedAt: now,
        },
      });
      if (declined.count === 0) {
        throw new BookingRuleError(409, "Booking request was already processed.");
      }

      return {
        decision: "DECLINED" as const,
        bookingId: booking.id,
        listing: booking.listing,
        tenant: booking.tenant,
      };
    }

    // Atomic confirmation preventing double booking
    if (booking.listing.listingType === "WHOLE_HOUSE") {
      const claimed = await tx.listing.updateMany({
        where: {
          id: booking.listingId,
          status: "AVAILABLE",
          bedCount: { gt: 0 },
        },
        data: {
          status: "RENTED",
          bedCount: 0,
        },
      });

      if (claimed.count === 0) {
        throw new BookingRuleError(
          409,
          "This house has already been rented to another tenant."
        );
      }

      await tx.booking.updateMany({
        where: {
          listingId: booking.listingId,
          id: { not: booking.id },
          status: "PENDING",
        },
        data: {
          status: "DECLINED",
          respondedAt: now,
        },
      });
    } else {
      const decremented = await tx.listing.updateMany({
        where: {
          id: booking.listingId,
          status: "AVAILABLE",
          bedCount: { gt: 0 },
        },
        data: {
          bedCount: { decrement: 1 },
        },
      });

      if (decremented.count === 0) {
        throw new BookingRuleError(
          409,
          "No vacant beds remain for this hostel listing."
        );
      }

      const freshListing = await tx.listing.findUnique({
        where: { id: booking.listingId },
        select: { bedCount: true },
      });

      if (freshListing && freshListing.bedCount <= 0) {
        await tx.listing.update({
          where: { id: booking.listingId },
          data: { status: "RENTED", bedCount: 0 },
        });
        await tx.booking.updateMany({
          where: {
            listingId: booking.listingId,
            id: { not: booking.id },
            status: "PENDING",
          },
          data: {
            status: "DECLINED",
            respondedAt: now,
          },
        });
      }
    }

    const confirmed = await tx.booking.updateMany({
      where: { id: booking.id, status: "PENDING" },
      data: {
        status: "CONFIRMED",
        respondedAt: now,
        tokenUsedAt: now,
      },
    });

    if (confirmed.count === 0) {
      throw new BookingRuleError(409, "Booking request was already processed.");
    }

    return {
      decision: "CONFIRMED" as const,
      bookingId: booking.id,
      listing: booking.listing,
      tenant: booking.tenant,
    };
    },
    { maxWait: 15000, timeout: 30000 }
  );
}

export async function respondToBookingByOwner(
  params: {
    bookingId: string;
    ownerId: string;
    action: "confirm" | "decline";
    now?: Date;
  },
  db: PrismaClient = defaultPrisma
) {
  return resolveBookingDecision(params, db);
}

export async function respondToBookingByToken(
  params: {
    token: string;
    action: "confirm" | "decline";
    now?: Date;
  },
  db: PrismaClient = defaultPrisma
) {
  return resolveBookingDecision(params, db);
}
