import { describe, expect, it, vi } from "vitest";
import {
  BOOKING_EXPIRY_HOURS,
  BookingRuleError,
  computeBookingExpiry,
  createBookingRequest,
  isBookingExpired,
  respondToBookingByOwner,
  respondToBookingByToken,
  validateGenderCompatibility,
} from "@/lib/bookings";

describe("Phase 4 Booking Rules & Concurrency", () => {
  it("computes and detects 24-hour expiry accurately", () => {
    const start = new Date("2026-11-27T10:00:00Z");
    const expiresAt = computeBookingExpiry(start);

    expect(expiresAt.getTime() - start.getTime()).toBe(
      BOOKING_EXPIRY_HOURS * 60 * 60 * 1000
    );
    expect(isBookingExpired(expiresAt, new Date("2026-11-28T09:59:59Z"))).toBe(
      false
    );
    expect(isBookingExpired(expiresAt, new Date("2026-11-28T10:00:00Z"))).toBe(
      true
    );
  });

  it("blocks opposite-gender bookings on the server", () => {
    expect(() => validateGenderCompatibility("BOYS", "GIRLS")).toThrowError(
      BookingRuleError
    );
    expect(() => validateGenderCompatibility("GIRLS", "BOYS")).toThrowError(
      /restricted to Boys/
    );
    expect(() => validateGenderCompatibility("BOYS", "BOYS")).not.toThrow();
    expect(() => validateGenderCompatibility("GIRLS", null)).not.toThrow();
  });

  it("enforces at most one active booking per tenant", async () => {
    const fakeTx = {
      booking: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findFirst: vi.fn().mockResolvedValue({ id: "existing_pending_1" }),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "tenant_1",
          role: "TENANT",
          gender: "BOYS",
          name: "Aarav",
          email: "aarav@example.com",
        }),
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      createBookingRequest(
        { tenantId: "tenant_1", listingId: "listing_2" },
        fakeDb as never
      )
    ).rejects.toThrowError(/already have an active booking request/);
  });

  it("prevents double-booking when whole house is already claimed", async () => {
    const now = new Date("2026-11-27T10:00:00Z");
    const fakeTx = {
      booking: {
        findFirst: vi.fn().mockResolvedValue({
          id: "booking_1",
          listingId: "house_1",
          status: "PENDING",
          tokenUsedAt: null,
          expiresAt: new Date("2026-11-28T10:00:00Z"),
          listing: {
            id: "house_1",
            ownerId: "owner_1",
            title: "1 BHK Madhapur",
            locality: "Madhapur",
            city: "Hyderabad",
            listingType: "WHOLE_HOUSE",
            owner: {
              id: "owner_1",
              name: "Owner",
              email: "owner@example.com",
              phone: "9999999999",
              whatsapp: "9999999999",
            },
          },
          tenant: {
            id: "tenant_1",
            name: "Tenant",
            email: "tenant@example.com",
            phone: "8888888888",
            whatsapp: "8888888888",
          },
        }),
      },
      listing: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }), // already claimed!
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      respondToBookingByOwner(
        {
          bookingId: "booking_1",
          ownerId: "owner_1",
          action: "confirm",
          now,
        },
        fakeDb as never
      )
    ).rejects.toThrowError(/already been rented/);
  });

  it("rejects confirmation if the 24-hour window has expired and marks booking EXPIRED", async () => {
    const now = new Date("2026-11-28T12:00:00Z");
    const updateBooking = vi.fn().mockResolvedValue({});
    const fakeTx = {
      booking: {
        findFirst: vi.fn().mockResolvedValue({
          id: "booking_expired",
          listingId: "house_1",
          status: "PENDING",
          tokenUsedAt: null,
          expiresAt: new Date("2026-11-28T10:00:00Z"),
          listing: {
            id: "house_1",
            ownerId: "owner_1",
            title: "1 BHK Madhapur",
            locality: "Madhapur",
            city: "Hyderabad",
            listingType: "WHOLE_HOUSE",
            owner: {
              id: "owner_1",
              name: "Owner",
              email: "owner@example.com",
              phone: "9999999999",
              whatsapp: "9999999999",
            },
          },
          tenant: {
            id: "tenant_1",
            name: "Tenant",
            email: "tenant@example.com",
            phone: "8888888888",
            whatsapp: "8888888888",
          },
        }),
        update: updateBooking,
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      respondToBookingByOwner(
        {
          bookingId: "booking_expired",
          ownerId: "owner_1",
          action: "confirm",
          now,
        },
        fakeDb as never
      )
    ).rejects.toThrowError(/expired after 24 hours/);

    expect(updateBooking).toHaveBeenCalledWith({
      where: { id: "booking_expired" },
      data: { status: "EXPIRED" },
    });
  });

  it("decrements hostel bedCount and marks RENTED when last bed is confirmed", async () => {
    const now = new Date("2026-11-27T10:00:00Z");
    const updateListing = vi.fn().mockResolvedValue({});
    const declineOtherBookings = vi.fn().mockResolvedValue({ count: 1 });
    const confirmBooking = vi.fn().mockResolvedValue({ count: 1 });

    const fakeTx = {
      booking: {
        findFirst: vi.fn().mockResolvedValue({
          id: "booking_hostel_last",
          listingId: "hostel_1",
          status: "PENDING",
          tokenUsedAt: null,
          expiresAt: new Date("2026-11-28T10:00:00Z"),
          listing: {
            id: "hostel_1",
            ownerId: "owner_1",
            title: "Boys PG Madhapur",
            locality: "Madhapur",
            city: "Hyderabad",
            listingType: "HOSTEL_BED",
            owner: {
              id: "owner_1",
              name: "Owner",
              email: "owner@example.com",
              phone: "9999999999",
              whatsapp: "9999999999",
            },
          },
          tenant: {
            id: "tenant_1",
            name: "Tenant",
            email: "tenant@example.com",
            phone: "8888888888",
            whatsapp: "8888888888",
          },
        }),
        updateMany: vi
          .fn()
          .mockImplementationOnce(declineOtherBookings)
          .mockImplementationOnce(confirmBooking),
      },
      listing: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({ bedCount: 0 }),
        update: updateListing,
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    const res = await respondToBookingByOwner(
      {
        bookingId: "booking_hostel_last",
        ownerId: "owner_1",
        action: "confirm",
        now,
      },
      fakeDb as never
    );

    expect(res.decision).toBe("CONFIRMED");
    expect(updateListing).toHaveBeenCalledWith({
      where: { id: "hostel_1" },
      data: { status: "RENTED", bedCount: 0 },
    });
  });

  it("rejects single-use token reuse once already processed", async () => {
    const fakeTx = {
      booking: {
        findFirst: vi.fn().mockResolvedValue({
          id: "booking_used",
          listingId: "house_1",
          status: "CONFIRMED",
          tokenUsedAt: new Date("2026-11-27T09:00:00Z"),
          expiresAt: new Date("2026-11-28T10:00:00Z"),
          listing: { ownerId: "owner_1" },
          tenant: { id: "tenant_1" },
        }),
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      respondToBookingByToken(
        { token: "used_token_1234567890", action: "confirm" },
        fakeDb as never
      )
    ).rejects.toThrowError(/already been confirmed/);
  });

  it("blocks booking requests for stale listings unconfirmed for > 15 days", async () => {
    const now = new Date("2026-11-27T12:00:00Z");
    const fakeTx = {
      booking: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findFirst: vi.fn().mockResolvedValue(null),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "tenant_1",
          role: "TENANT",
          gender: "BOYS",
          name: "Aarav",
          email: "aarav@example.com",
        }),
      },
      listing: {
        findUnique: vi.fn().mockResolvedValue({
          id: "stale_house",
          status: "AVAILABLE",
          bedCount: 1,
          gender: "BOYS",
          lastConfirmedAt: new Date("2026-11-01T12:00:00Z"), // 26 days old
          owner: { id: "owner_1", name: "Owner", email: "o@example.com" },
        }),
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      createBookingRequest(
        { tenantId: "tenant_1", listingId: "stale_house", now },
        fakeDb as never
      )
    ).rejects.toThrowError(/no longer available/);
  });

  it("blocks another owner from responding to someone else's booking", async () => {
    const fakeTx = {
      booking: {
        findFirst: vi.fn().mockResolvedValue({
          id: "booking_1",
          listingId: "house_1",
          status: "PENDING",
          tokenUsedAt: null,
          expiresAt: new Date("2026-11-28T10:00:00Z"),
          listing: { ownerId: "real_owner" },
          tenant: { id: "tenant_1" },
        }),
      },
    };

    const fakeDb = {
      $transaction: async (cb: (tx: typeof fakeTx) => Promise<unknown>) =>
        cb(fakeTx),
    };

    await expect(
      respondToBookingByOwner(
        {
          bookingId: "booking_1",
          ownerId: "intruder_owner",
          action: "confirm",
        },
        fakeDb as never
      )
    ).rejects.toThrowError(/only respond to requests for your own listings/);
  });
});
