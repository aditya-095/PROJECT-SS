import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { ListingForm } from "@/components/ListingForm";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER") redirect("/dashboard/tenant");

  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
  });

  if (!listing) {
    notFound();
  }
  if (listing.ownerId !== user.userId) {
    redirect("/dashboard/owner");
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="dashboard" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
              Edit Listing
            </p>
            <h1 className="mt-1.5 font-serif text-4xl font-medium text-[#1C201D]">
              {listing.title}
            </h1>
          </div>
          <Link
            href="/dashboard/owner"
            className="text-sm font-medium text-[#193B32] hover:underline"
          >
            &larr; Back to dashboard
          </Link>
        </div>

        <ListingForm
          mode="edit"
          initialValues={{
            id: listing.id,
            title: listing.title,
            description: listing.description ?? "",
            listingType: listing.listingType,
            houseCategory: listing.houseCategory,
            gender: listing.gender,
            city: listing.city,
            locality: listing.locality,
            monthlyRent: listing.monthlyRent,
            securityDeposit: listing.securityDeposit,
            maintenance: listing.maintenance,
            furnishing: listing.furnishing,
            bedrooms: listing.bedrooms,
            bathrooms: listing.bathrooms,
            floorInfo: listing.floorInfo ?? "",
            bedCount: listing.bedCount,
            photos: listing.photos,
            status: listing.status,
          }}
        />
      </main>
    </div>
  );
}
