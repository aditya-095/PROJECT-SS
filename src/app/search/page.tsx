import { Navbar } from "@/components/Navbar";
import {
  SearchClient,
  type PublicListingCard,
  type SearchInitialFilters,
} from "@/components/SearchClient";
import { prisma, withDbRetry } from "@/lib/prisma";
import {
  buildListingOrderBy,
  buildListingWhereClause,
  parseSearchParams,
} from "@/lib/search";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const parsed = parseSearchParams(rawParams);

  const listings = await withDbRetry(() =>
    prisma.listing.findMany({
      where: buildListingWhereClause(parsed),
      orderBy: buildListingOrderBy(parsed.sort),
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
        lastConfirmedAt: true,
      },
    })
  );

  const serialized: PublicListingCard[] = listings.map((item) => ({
    ...item,
    lastConfirmedAt: item.lastConfirmedAt.toISOString(),
  }));

  const initialFilters: SearchInitialFilters = {
    city: parsed.city ?? "",
    locality: parsed.locality ?? "",
    minRent: parsed.minRent !== undefined ? String(parsed.minRent) : "",
    maxRent: parsed.maxRent !== undefined ? String(parsed.maxRent) : "",
    categories: parsed.categories ?? [],
    furnishings: parsed.furnishings ?? [],
    listingType: parsed.listingType ?? "",
    gender: parsed.gender ?? "",
    sort: parsed.sort ?? "recently_confirmed",
  };

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="search" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <SearchClient
          key={JSON.stringify(initialFilters)}
          listings={serialized}
          initialFilters={initialFilters}
        />
      </main>
    </div>
  );
}
