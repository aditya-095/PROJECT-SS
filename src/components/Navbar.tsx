import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileNav } from "@/components/MobileNav";

interface NavbarProps {
  active?: "home" | "search" | "dashboard" | "list";
}

export async function Navbar({ active = "home" }: NavbarProps) {
  const user = await getSessionUser();

  const linkClass = (isActive: boolean) =>
    `text-sm transition-colors pb-1 ${
      isActive
        ? "font-semibold text-[#193B32] border-b-2 border-[#193B32]"
        : "font-medium text-[#5E645D] hover:text-[#1C201D]"
    }`;

  const dashboardHref =
    user?.role === "OWNER" ? "/dashboard/owner" : "/dashboard/tenant";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DDD0] bg-[#FAF8F4]/95 backdrop-blur-sm relative">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand mark */}
        <Link href="/" className="flex items-center gap-3 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#193B32] text-[#FAF8F4] transition-transform group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                d="M4 11.5L12 5L20 11.5V19.5C20 20.0523 19.5523 20.5 19 20.5H5C4.44772 20.5 4 20.0523 4 19.5V11.5Z"
                fill="currentColor"
                fillOpacity="0.16"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M9.5 20.5V14.5C9.5 13.1193 10.6193 12 12 12C13.3807 12 14.5 13.1193 14.5 14.5V20.5"
                fill="#FAF8F4"
              />
            </svg>
          </span>
          <div className="leading-none">
            <span className="block font-serif text-base font-semibold tracking-[0.06em] text-[#193B32]">
              SIDE STREET
            </span>
            <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.18em] text-[#767B73]">
              FIND YOUR PLACE.
            </span>
          </div>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/" className={linkClass(active === "home")}>
            Home
          </Link>
          {user?.role !== "OWNER" ? (
            <Link href="/search" className={linkClass(active === "search")}>
              Search
            </Link>
          ) : null}
          {user ? (
            <Link href={dashboardHref} className={linkClass(active === "dashboard")}>
              {user.role === "OWNER" ? "Owner dashboard" : "My bookings"}
            </Link>
          ) : null}
          {user?.role !== "TENANT" ? (
            <Link
              href={user?.role === "OWNER" ? "/listings/new" : "/signup?role=OWNER"}
              className={linkClass(active === "list")}
            >
              List a property
            </Link>
          ) : null}
        </nav>

        {/* Right Auth Actions (Desktop) */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <>
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 rounded-full border border-[#DDD5C7] bg-[#F1ECE2] px-3.5 py-1.5 text-xs font-medium text-[#1C201D] hover:border-[#193B32] transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#193B32]" />
                <span>{user.name.split(" ")[0]}</span>
                <span className="text-[#767B73]">
                  ({user.role === "OWNER" ? "Owner" : "Tenant"})
                </span>
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-[#1C201D] hover:text-[#193B32] transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-[#193B32] px-4 py-2 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Drawer */}
        <MobileNav
          active={active}
          user={user ? { name: user.name, role: user.role } : null}
        />
      </div>
    </header>
  );
}
