import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { ListingForm } from "@/components/ListingForm";

export default async function NewListingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/listings/new");
  if (user.role !== "OWNER") redirect("/dashboard/tenant");

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar active="list" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
              Owner Studio
            </p>
            <h1 className="mt-1.5 font-serif text-4xl font-medium text-[#1C201D]">
              List a property
            </h1>
            <p className="mt-1 text-sm text-[#5E645D]">
              Publish a whole house or hostel bed with clear rent, deposit, and
              maintenance.
            </p>
          </div>
          <Link
            href="/dashboard/owner"
            className="text-sm font-medium text-[#193B32] hover:underline"
          >
            &larr; Back to dashboard
          </Link>
        </div>

        <ListingForm mode="create" />
      </main>
    </div>
  );
}
