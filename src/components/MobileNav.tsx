"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";

export function MobileNav({
  active,
  user,
}: {
  active?: "home" | "search" | "dashboard" | "list";
  user: {
    name: string;
    role: "TENANT" | "OWNER";
  } | null;
}) {
  const [open, setOpen] = useState(false);

  const dashboardHref =
    user?.role === "OWNER" ? "/dashboard/owner" : "/dashboard/tenant";

  const itemClass = (isActive: boolean) =>
    `block rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
      isActive
        ? "bg-[#E6EFE9] font-semibold text-[#193B32]"
        : "font-medium text-[#1C201D] hover:bg-[#F1ECE2]"
    }`;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DDD0] bg-white text-[#1C201D] cursor-pointer"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-full border-b border-[#E4DDD0] bg-[#FAF8F4] px-4 py-4 shadow-lg">
          <nav className="space-y-1">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={itemClass(active === "home")}
            >
              Home
            </Link>
            {user?.role !== "OWNER" ? (
              <Link
                href="/search"
                onClick={() => setOpen(false)}
                className={itemClass(active === "search")}
              >
                Search homes
              </Link>
            ) : null}
            {user ? (
              <Link
                href={dashboardHref}
                onClick={() => setOpen(false)}
                className={itemClass(active === "dashboard")}
              >
                {user.role === "OWNER" ? "Owner dashboard" : "My bookings"}
              </Link>
            ) : null}
            {user?.role !== "TENANT" ? (
              <Link
                href={
                  user?.role === "OWNER"
                    ? "/listings/new"
                    : "/signup?role=OWNER"
                }
                onClick={() => setOpen(false)}
                className={itemClass(active === "list")}
              >
                List a property
              </Link>
            ) : null}
          </nav>

          <div className="mt-4 border-t border-[#E4DDD0] pt-3 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs font-medium text-[#5E645D]">
                  Signed in as <strong className="text-[#1C201D]">{user.name}</strong>
                </span>
                <LogoutButton />
              </>
            ) : (
              <div className="flex w-full items-center gap-3">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-[#DDD5C7] bg-white py-2 text-center text-xs font-semibold text-[#1C201D]"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full bg-[#193B32] py-2 text-center text-xs font-semibold text-[#FAF8F4]"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
