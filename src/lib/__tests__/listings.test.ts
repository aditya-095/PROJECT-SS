import { describe, expect, it } from "vitest";
import {
  formatRelativeConfirmation,
  getInitialMoveInAmount,
  isListingStale,
} from "@/lib/listings";
import { createListingSchema } from "@/lib/validations/listing";

describe("Phase 2 Listings & Availability", () => {
  it("forces bedCount to 1 for WHOLE_HOUSE listings", () => {
    const parsed = createListingSchema.safeParse({
      title: "1 BHK near Metro Station",
      listingType: "WHOLE_HOUSE",
      houseCategory: "ONE_BHK",
      gender: "BOYS",
      city: "Hyderabad",
      locality: "Madhapur",
      monthlyRent: 8000,
      securityDeposit: 16000,
      maintenance: 500,
      furnishing: "SEMI_FURNISHED",
      bedCount: 5,
      photos: [],
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.bedCount).toBe(1);
    }
  });

  it("keeps bedCount for HOSTEL_BED listings", () => {
    const parsed = createListingSchema.safeParse({
      title: "Shared PG near Hitec City",
      listingType: "HOSTEL_BED",
      houseCategory: "PG_HOSTEL",
      gender: "GIRLS",
      city: "Hyderabad",
      locality: "Hitec City",
      monthlyRent: 6500,
      securityDeposit: 6500,
      maintenance: 0,
      furnishing: "FURNISHED",
      bedCount: 4,
      photos: [],
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.bedCount).toBe(4);
    }
  });

  it("rejects invalid photo URLs", () => {
    const parsed = createListingSchema.safeParse({
      title: "1 BHK in Madhapur",
      listingType: "WHOLE_HOUSE",
      houseCategory: "ONE_BHK",
      gender: "BOYS",
      city: "Hyderabad",
      locality: "Madhapur",
      monthlyRent: 8000,
      securityDeposit: 16000,
      maintenance: 500,
      furnishing: "FURNISHED",
      photos: ["not-a-url"],
    });

    expect(parsed.success).toBe(false);
  });

  it("detects 15-day staleness accurately", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    const fresh = new Date("2026-11-15T12:00:00Z"); // 11 days ago
    const stale = new Date("2026-11-01T12:00:00Z"); // 25 days ago

    expect(isListingStale(fresh, now)).toBe(false);
    expect(isListingStale(stale, now)).toBe(true);
    expect(formatRelativeConfirmation(fresh, now)).toBe("Confirmed 11 days ago");
    expect(formatRelativeConfirmation(stale, now)).toBe("Confirmation needed");
  });

  it("calculates initial move-in amount accurately", () => {
    expect(
      getInitialMoveInAmount({
        monthlyRent: 8000,
        securityDeposit: 16000,
        maintenance: 500,
      })
    ).toBe(24500);
  });
});
