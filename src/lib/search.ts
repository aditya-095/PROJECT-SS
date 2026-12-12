import type {
  Furnishing,
  Gender,
  HouseCategory,
  ListingType,
  Prisma,
} from "@prisma/client";
import { getAvailabilityCutoff } from "@/lib/listings";

export type SearchSortOption = "recently_confirmed" | "lowest_rent";

export interface ListingSearchFilters {
  city?: string;
  locality?: string;
  minRent?: number;
  maxRent?: number;
  categories?: HouseCategory[];
  furnishings?: Furnishing[];
  listingType?: ListingType;
  gender?: Gender;
  sort?: SearchSortOption;
}

const VALID_CATEGORIES = new Set<HouseCategory>([
  "ONE_BHK",
  "TWO_BHK",
  "STUDIO",
  "SINGLE_ROOM",
  "PG_HOSTEL",
]);

const VALID_FURNISHINGS = new Set<Furnishing>([
  "FURNISHED",
  "SEMI_FURNISHED",
  "UNFURNISHED",
]);

function parseCsvOrArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .flatMap((entry) => entry.split(","))
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseSearchParams(
  raw: Record<string, string | string[] | undefined>
): ListingSearchFilters {
  const getSingle = (key: string): string | undefined => {
    const val = raw[key];
    return Array.isArray(val) ? val[0]?.trim() : val?.trim();
  };

  const minRentRaw = getSingle("minRent");
  const maxRentRaw = getSingle("maxRent");
  const minRent = minRentRaw && /^\d+$/.test(minRentRaw) ? Number(minRentRaw) : undefined;
  const maxRent = maxRentRaw && /^\d+$/.test(maxRentRaw) ? Number(maxRentRaw) : undefined;

  const categories = parseCsvOrArray(raw.category).filter((c): c is HouseCategory =>
    VALID_CATEGORIES.has(c as HouseCategory)
  );

  const furnishings = parseCsvOrArray(raw.furnishing).filter((f): f is Furnishing =>
    VALID_FURNISHINGS.has(f as Furnishing)
  );

  const rawListingType = getSingle("listingType");
  const listingType =
    rawListingType === "WHOLE_HOUSE" || rawListingType === "HOSTEL_BED"
      ? rawListingType
      : undefined;

  const rawGender = getSingle("gender");
  const gender =
    rawGender === "BOYS" || rawGender === "GIRLS" ? rawGender : undefined;

  const rawSort = getSingle("sort");
  const sort: SearchSortOption =
    rawSort === "lowest_rent" ? "lowest_rent" : "recently_confirmed";

  return {
    city: getSingle("city") || undefined,
    locality: getSingle("locality") || undefined,
    minRent,
    maxRent,
    categories: categories.length > 0 ? categories : undefined,
    furnishings: furnishings.length > 0 ? furnishings : undefined,
    listingType,
    gender,
    sort,
  };
}

export function buildListingWhereClause(
  filters: ListingSearchFilters,
  now: Date = new Date()
): Prisma.ListingWhereInput {
  const where: Prisma.ListingWhereInput = {
    status: "AVAILABLE",
    bedCount: { gt: 0 },
    lastConfirmedAt: { gte: getAvailabilityCutoff(now) },
  };

  if (filters.city) {
    where.city = { contains: filters.city, mode: "insensitive" };
  }
  if (filters.locality) {
    where.locality = { contains: filters.locality, mode: "insensitive" };
  }
  if (filters.minRent !== undefined || filters.maxRent !== undefined) {
    where.monthlyRent = {
      ...(filters.minRent !== undefined ? { gte: filters.minRent } : {}),
      ...(filters.maxRent !== undefined ? { lte: filters.maxRent } : {}),
    };
  }
  if (filters.categories && filters.categories.length > 0) {
    where.houseCategory = { in: filters.categories };
  }
  if (filters.furnishings && filters.furnishings.length > 0) {
    where.furnishing = { in: filters.furnishings };
  }
  if (filters.listingType) {
    where.listingType = filters.listingType;
  }
  if (filters.gender) {
    where.gender = filters.gender;
  }

  return where;
}

export function buildListingOrderBy(
  sort: SearchSortOption = "recently_confirmed"
): Prisma.ListingOrderByWithRelationInput[] {
  if (sort === "lowest_rent") {
    return [{ monthlyRent: "asc" }, { lastConfirmedAt: "desc" }];
  }
  return [{ lastConfirmedAt: "desc" }, { monthlyRent: "asc" }];
}
