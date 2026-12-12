"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F6F2EA] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-[#E4DDD0] bg-white p-9 text-center shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8F3D26]">
          Temporary Connection Issue
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1C201D]">
          Something took longer than expected
        </h1>
        <p className="mt-2 text-sm text-[#5E645D]">
          Our database may be waking up from sleep. Click retry to reload this
          page cleanly.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-full border border-[#DDD5C7] bg-[#FAF8F4] px-6 py-2.5 text-sm font-medium text-[#1C201D]"
          >
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
