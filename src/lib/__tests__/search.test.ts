import { describe, expect, it } from "vitest";
import {
  buildListingOrderBy,
  buildListingWhereClause,
  parseSearchParams,
} from "@/lib/search";

describe("Phase 3 Search & Visibility Filters", () => {
  it("parses multi-value category, furnishing, budget, and sort params", () => {
    const parsed = parseSearchParams({
      city: "Hyderabad",
      locality: "Madhapur",
      minRent: "5000",
      maxRent: "10000",
      category: "ONE_BHK,SINGLE_ROOM",
      furnishing: ["FURNISHED", "SEMI_FURNISHED"],
      gender: "BOYS",
      sort: "lowest_rent",
    });

    expect(parsed).toEqual({
      city: "Hyderabad",
      locality: "Madhapur",
      minRent: 5000,
      maxRent: 10000,
      categories: ["ONE_BHK", "SINGLE_ROOM"],
      furnishings: ["FURNISHED", "SEMI_FURNISHED"],
      listingType: undefined,
      gender: "BOYS",
      sort: "lowest_rent",
    });
  });

  it("always enforces AVAILABLE status, bedCount > 0, and 15-day confirmation cutoff", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    const where = buildListingWhereClause(
      {
        city: "Hyderabad",
        minRent: 5000,
        maxRent: 10000,
        gender: "GIRLS",
      },
      now
    );

    expect(where.status).toBe("AVAILABLE");
    expect(where.bedCount).toEqual({ gt: 0 });
    expect(where.lastConfirmedAt).toEqual({
      gte: new Date("2026-11-11T12:00:00Z"),
    });
    expect(where.monthlyRent).toEqual({ gte: 5000, lte: 10000 });
    expect(where.gender).toBe("GIRLS");
  });

  it("orders correctly by lowest_rent and recently_confirmed", () => {
    expect(buildListingOrderBy("lowest_rent")).toEqual([
      { monthlyRent: "asc" },
      { lastConfirmedAt: "desc" },
    ]);
    expect(buildListingOrderBy("recently_confirmed")).toEqual([
      { lastConfirmedAt: "desc" },
      { monthlyRent: "asc" },
    ]);
  });
});
