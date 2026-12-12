import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-16">
        <div className="w-full rounded-3xl border border-[#E4DDD0] bg-white p-10 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
            Page Not Found
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#1C201D]">
            We couldn&apos;t find that page
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#5E645D]">
            The listing may have been removed or the link may be incorrect.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/search"
              className="rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24]"
            >
              Browse homes
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[#DDD5C7] bg-[#FAF8F4] px-6 py-2.5 text-sm font-medium text-[#1C201D]"
            >
              Go home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
