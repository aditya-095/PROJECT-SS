import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  Plus,
  ShieldCheck,
  Tag,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { HeroSearchCard } from "@/components/HeroSearchCard";
import {
  HeroShowcaseCarousel,
  type HeroSlideItem,
} from "@/components/HeroShowcaseCarousel";
import type { HouseTone } from "@/components/HouseIllustration";
import { ListingPhoto } from "@/components/ListingPhoto";
import { getSessionUser } from "@/lib/auth";
import {
  formatINR,
  formatRelativeConfirmation,
  FURNISHING_LABELS,
  GENDER_LABELS,
  getInitialMoveInAmount,
  HOUSE_CATEGORY_LABELS,
  isListingStale,
  LISTING_STATUS_LABELS,
  LISTING_TYPE_LABELS,
  pickIllustrationTone,
} from "@/lib/listings";
import { prisma, withDbRetry } from "@/lib/prisma";
import { buildListingOrderBy, buildListingWhereClause } from "@/lib/search";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionUser();
  const isOwner = session?.role === "OWNER";

  let recentListings: Array<{
    id: string;
    title: string;
    listingType: "WHOLE_HOUSE" | "HOSTEL_BED";
    houseCategory: "ONE_BHK" | "TWO_BHK" | "STUDIO" | "SINGLE_ROOM" | "PG_HOSTEL";
    gender: "BOYS" | "GIRLS" | null;
    locality: string;
    city: string;
    monthlyRent: number;
    securityDeposit: number;
    maintenance: number;
    furnishing: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
    bedrooms: number;
    bathrooms: number;
    bedCount: number;
    photos: string[];
    status: "AVAILABLE" | "RENTED" | "HIDDEN";
    lastConfirmedAt: Date;
  }> = [];

  let ownerStats = {
    totalListings: 0,
    liveListings: 0,
    pendingRequests: 0,
    staleListings: 0,
  };

  try {
    if (isOwner && session) {
      const [ownerListings, pendingCount] = await withDbRetry(() =>
        Promise.all([
          prisma.listing.findMany({
            where: { ownerId: session.userId },
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              title: true,
              listingType: true,
              houseCategory: true,
              gender: true,
              locality: true,
              city: true,
              monthlyRent: true,
              securityDeposit: true,
              maintenance: true,
              furnishing: true,
              bedrooms: true,
              bathrooms: true,
              bedCount: true,
              photos: true,
              status: true,
              lastConfirmedAt: true,
            },
          }),
          prisma.booking.count({
            where: {
              listing: { ownerId: session.userId },
              status: "PENDING",
              expiresAt: { gt: new Date() },
            },
          }),
        ])
      );

      recentListings = ownerListings.slice(0, 3);
      ownerStats = {
        totalListings: ownerListings.length,
        liveListings: ownerListings.filter(
          (l) =>
            l.status === "AVAILABLE" &&
            l.bedCount > 0 &&
            !isListingStale(l.lastConfirmedAt)
        ).length,
        pendingRequests: pendingCount,
        staleListings: ownerListings.filter(
          (l) => l.status === "AVAILABLE" && isListingStale(l.lastConfirmedAt)
        ).length,
      };
    } else {
      recentListings = await withDbRetry(() =>
        prisma.listing.findMany({
          where: buildListingWhereClause({}),
          orderBy: buildListingOrderBy("recently_confirmed"),
          take: 5,
          select: {
            id: true,
            title: true,
            listingType: true,
            houseCategory: true,
            gender: true,
            locality: true,
            city: true,
            monthlyRent: true,
            securityDeposit: true,
            maintenance: true,
            furnishing: true,
            bedrooms: true,
            bathrooms: true,
            bedCount: true,
            photos: true,
            status: true,
            lastConfirmedAt: true,
          },
        })
      );
    }
  } catch (error) {
    console.error("HomePage fetch warning:", error);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2EA]">
      <Navbar active="home" />

      <main className="flex-1">
        {/* Hero Section (Role-Aware: Owner Workspace vs Tenant Search) */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
          {isOwner ? (
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Owner Hero & Quick Actions */}
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5E645D]">
                    Owner Workspace
                  </p>
                  <h1 className="mt-3 font-serif text-5xl font-medium tracking-[-0.02em] text-[#1C201D] sm:text-6xl">
                    Manage your rentals.
                  </h1>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-[#5E645D]">
                    Publish vacant houses or hostel beds in minutes, confirm
                    availability every 15 days, and respond directly to tenant
                    requests—with zero brokers.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E4DDD0] bg-white p-6 shadow-[0_10px_30px_-10px_rgba(25,59,50,0.08)] space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
                        Live Listings
                      </p>
                      <p className="mt-1 font-serif text-2xl font-medium text-[#193B32]">
                        {ownerStats.liveListings}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
                        Pending
                      </p>
                      <p className="mt-1 font-serif text-2xl font-medium text-[#8C6A2E]">
                        {ownerStats.pendingRequests}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
                        Need Check
                      </p>
                      <p
                        className={`mt-1 font-serif text-2xl font-medium ${
                          ownerStats.staleListings > 0
                            ? "text-[#A94E35]"
                            : "text-[#1C201D]"
                        }`}
                      >
                        {ownerStats.staleListings}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/listings/new"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      List a property
                    </Link>
                    <Link
                      href="/dashboard/owner"
                      className="inline-flex items-center rounded-full border border-[#193B32] bg-white px-5 py-2.5 text-sm font-medium text-[#193B32] hover:bg-[#E6EFE9] transition-colors"
                    >
                      Open Owner Dashboard
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right Owner Hosting Overview Card */}
              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-[#E4DDD0] bg-[#FAF8F4] p-7 sm:p-9 shadow-[0_18px_40px_-20px_rgba(25,59,50,0.12)] space-y-6">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
                      Direct Owner Controls
                    </p>
                    <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
                      Stay in control of every booking
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-start gap-3.5 rounded-2xl border border-[#E4DDD0] bg-white p-4">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                        <ClipboardCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#1C201D]">
                          One-click 15-day confirmation
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5E645D]">
                          Confirm availability in your dashboard every 15 days so
                          tenants know your rooms or beds are genuinely open.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5 rounded-2xl border border-[#E4DDD0] bg-white p-4">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                        <Clock className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#1C201D]">
                          24-hour booking decisions
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5E645D]">
                          Approve or decline requests from your email link or
                          Owner Dashboard. Hostel bed counts decrement
                          automatically on confirmation.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5 rounded-2xl border border-[#E4DDD0] bg-white p-4">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                        <ShieldCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#1C201D]">
                          Private until you confirm
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5E645D]">
                          Your phone and WhatsApp stay hidden from browsing and
                          are shared only with the tenant you confirm.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Tenant Copy & Search Card */}
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5E645D]">
                    Rental Homes, Made Simple
                  </p>
                  <h1 className="mt-3 font-serif text-5xl font-medium tracking-[-0.02em] text-[#1C201D] sm:text-6xl">
                    Find your place.
                  </h1>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-[#5E645D]">
                    A simpler way to discover rental homes and hostel beds and
                    connect directly with property owners.
                  </p>
                </div>

                <HeroSearchCard />
              </div>

              {/* Right 5-Slide Live Property Showcase Carousel */}
              <div className="lg:col-span-6">
                {(() => {
                  const defaultSlides: HeroSlideItem[] = [
                    {
                      id: "default-slide-1",
                      href: "/search?category=ONE_BHK",
                      imageUrl: null,
                      fallbackTone: "sage",
                      isLive: false,
                      badgeText: "Sample Preview",
                      tagText: "1 BHK · Whole house",
                      subtitle: "1 BHK · Madhapur, Hyderabad",
                      title: "Bright 1 BHK near Metro",
                      monthlyRent: 8000,
                      initialAmount: 24500,
                    },
                    {
                      id: "default-slide-2",
                      href: "/search?category=TWO_BHK",
                      imageUrl: null,
                      fallbackTone: "ochre",
                      isLive: false,
                      badgeText: "Sample Preview",
                      tagText: "2 BHK · Whole house",
                      subtitle: "2 BHK · Kukatpally, Hyderabad",
                      title: "Spacious 2 BHK for Sharing",
                      monthlyRent: 9500,
                      initialAmount: 28000,
                    },
                    {
                      id: "default-slide-3",
                      href: "/search?listingType=HOSTEL_BED",
                      imageUrl: null,
                      fallbackTone: "forest",
                      isLive: false,
                      badgeText: "Sample Preview",
                      tagText: "Hostel bed · PG",
                      subtitle: "Hostel / PG · Hitec City",
                      title: "Furnished Student Hostel Bed",
                      monthlyRent: 6500,
                      initialAmount: 13000,
                    },
                    {
                      id: "default-slide-4",
                      href: "/search?category=STUDIO",
                      imageUrl: null,
                      fallbackTone: "slate",
                      isLive: false,
                      badgeText: "Sample Preview",
                      tagText: "Studio · Furnished",
                      subtitle: "Studio · Gachibowli, Hyderabad",
                      title: "Quiet Studio near IT Park",
                      monthlyRent: 7500,
                      initialAmount: 18500,
                    },
                    {
                      id: "default-slide-5",
                      href: "/search?category=SINGLE_ROOM",
                      imageUrl: null,
                      fallbackTone: "sage",
                      isLive: false,
                      badgeText: "Sample Preview",
                      tagText: "Single room",
                      subtitle: "Single room · Ameerpet",
                      title: "Budget Single Room",
                      monthlyRent: 5800,
                      initialAmount: 12000,
                    },
                  ];

                  const liveSlides: HeroSlideItem[] = recentListings
                    .slice(0, 5)
                    .map((item) => ({
                      id: item.id,
                      href: `/listings/${item.id}`,
                      imageUrl: item.photos[0] ?? null,
                      fallbackTone: pickIllustrationTone(item.id) as HouseTone,
                      isLive: true,
                      badgeText: formatRelativeConfirmation(item.lastConfirmedAt),
                      tagText: item.gender
                        ? `${GENDER_LABELS[item.gender]} · ${LISTING_TYPE_LABELS[item.listingType]}`
                        : LISTING_TYPE_LABELS[item.listingType],
                      subtitle: `${HOUSE_CATEGORY_LABELS[item.houseCategory]} · ${item.locality}, ${item.city}`,
                      title: item.title,
                      monthlyRent: item.monthlyRent,
                      initialAmount: getInitialMoveInAmount(item),
                    }));

                  const heroSlides: HeroSlideItem[] = [
                    ...liveSlides,
                    ...defaultSlides.slice(liveSlides.length, 5),
                  ];

                  return <HeroShowcaseCarousel slides={heroSlides} />;
                })()}
              </div>
            </div>
          )}
        </section>

        {/* 3 Value Pillars Strip */}
        <section className="border-y border-[#E4DDD0] bg-[#FAF8F4]">
          {isOwner ? (
            <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <Building2 className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Houses &amp; hostel beds
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  List a whole home or individual hostel beds with clear gender
                  rules, rent, security deposit, and maintenance.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Automatic inventory
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  Confirmed houses mark rented automatically, and hostel bed
                  counts decrease by one so you never get double-booked.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <Tag className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Direct UPI or cash
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  Connect with confirmed tenants by phone or WhatsApp and settle
                  rent and deposit directly—with no middlemen.
                </p>
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <Wallet className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Budget first
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  Start with what you can spend. Set a rent range, city, locality,
                  and gender filter, and see only homes that fit.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Confirmed availability
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  Every listing shows when the owner last confirmed it. Stale
                  listings unconfirmed for 15 days are automatically hidden.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFE9] text-[#193B32]">
                  <Tag className="h-4 w-4" />
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1C201D]">
                  Honest pricing
                </h2>
                <p className="text-sm leading-relaxed text-[#5E645D]">
                  See the full upfront cost—monthly rent, security deposit, and
                  maintenance—before you ever send a booking request.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Listings Preview Section (Owner's Own Properties vs Freshly Confirmed Public Homes) */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
                {isOwner ? "Your Portfolio" : "Freshly Confirmed"}
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
                {isOwner ? "Your recently updated properties" : "Homes ready to move into"}
              </h2>
            </div>
            <Link
              href={isOwner ? "/dashboard/owner" : "/search"}
              className="text-sm font-medium text-[#193B32] underline-offset-4 hover:underline"
            >
              {isOwner ? "Manage all properties" : "View all homes"}
            </Link>
          </div>

          {recentListings.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[#E4DDD0] bg-white p-8 text-center">
              <p className="font-serif text-2xl font-medium text-[#1C201D]">
                {isOwner
                  ? "You have not listed any properties yet"
                  : "No live listings published yet"}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5E645D]">
                {isOwner
                  ? "Add your first whole house or hostel bed with transparent rent, deposit, and maintenance."
                  : "Property owners can publish whole houses or hostel beds in minutes, and freshly confirmed homes will appear right here."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {isOwner ? (
                  <Link
                    href="/listings/new"
                    className="rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24]"
                  >
                    + Add your first property
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/signup?role=OWNER"
                      className="rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24]"
                    >
                      List a property
                    </Link>
                    <Link
                      href="/search"
                      className="rounded-full border border-[#DDD5C7] bg-[#FAF8F4] px-5 py-2.5 text-xs font-semibold text-[#1C201D]"
                    >
                      Open search page
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {recentListings.slice(0, 3).map((item) => {
                const confirmedLabel = formatRelativeConfirmation(
                  item.lastConfirmedAt
                );
                const initialAmount = getInitialMoveInAmount(item);
                const cardHref = isOwner
                  ? `/listings/${item.id}/edit`
                  : `/listings/${item.id}`;

                return (
                  <Link
                    key={item.id}
                    href={cardHref}
                    className="group overflow-hidden rounded-2xl border border-[#E4DDD0] bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(25,59,50,0.14)]"
                  >
                    <div className="relative bg-[#DCD6CA]">
                      <ListingPhoto
                        src={item.photos[0]}
                        alt={item.title}
                        listingId={item.id}
                        className="w-full h-44 object-cover"
                      />
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-[#E6EFE9] px-2.5 py-1 text-[11px] font-medium text-[#193B32]">
                        {isOwner
                          ? LISTING_STATUS_LABELS[item.status]
                          : item.gender
                            ? GENDER_LABELS[item.gender]
                            : LISTING_TYPE_LABELS[item.listingType]}
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-serif text-2xl font-medium text-[#1C201D]">
                          {formatINR(item.monthlyRent)}
                        </span>
                        <span className="text-xs text-[#767B73]">
                          / {item.listingType === "HOSTEL_BED" ? "bed / month" : "month"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#1C201D] line-clamp-1">
                        {isOwner
                          ? item.title
                          : `${HOUSE_CATEGORY_LABELS[item.houseCategory]} in ${item.locality}, ${item.city}`}
                      </p>
                      <p className="mt-1 text-xs text-[#767B73]">
                        {item.bedrooms} bed · {item.bathrooms} bath ·{" "}
                        {FURNISHING_LABELS[item.furnishing]}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-[11px] text-[#5E645D]">
                        <span>Initial amount {formatINR(initialAmount)}</span>
                        <span className="font-medium text-[#193B32]">
                          {confirmedLabel}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* How It Works */}
        <section className="border-t border-[#E4DDD0] bg-[#FAF8F4]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
              How It Works
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
              {isOwner
                ? "Three steps to welcome verified tenants"
                : "Three steps to your next home"}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {(isOwner
                ? [
                    {
                      num: "01",
                      title: "Publish your listing",
                      desc: "Add your house or hostel bed count, gender rule, rent, deposit, maintenance, and photos.",
                    },
                    {
                      num: "02",
                      title: "Confirm availability",
                      desc: "Click confirm every 15 days in your Owner Dashboard so tenants trust your listing is active.",
                    },
                    {
                      num: "03",
                      title: "Approve & connect",
                      desc: "Confirm booking requests within 24 hours to unlock tenant phone and WhatsApp details directly.",
                    },
                  ]
                : [
                    {
                      num: "01",
                      title: "Set your budget",
                      desc: "Choose a rent range, city, locality, and gender filter. That is all you need to begin.",
                    },
                    {
                      num: "02",
                      title: "Compare with confidence",
                      desc: "Inspect full rent, deposit, and maintenance details alongside the owner's last confirmation date.",
                    },
                    {
                      num: "03",
                      title: "Contact the owner",
                      desc: "Send a booking request. Once confirmed within 24 hours, get phone and WhatsApp details directly.",
                    },
                  ]
              ).map((step) => (
                <div key={step.num} className="border-t border-[#DDD5C7] pt-5">
                  <span className="font-serif text-3xl text-[#8C948D]">
                    {step.num}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-[#1C201D]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5E645D]">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="bg-[#193B32] text-[#FAF8F4]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-serif text-3xl font-medium leading-tight">
                {isOwner
                  ? "Have another vacant room or hostel bed?"
                  : "Ready to find your next home?"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#D4DFDA]">
                {isOwner
                  ? "Search your existing portfolio, refresh 15-day availability, or publish a new listing from your Owner Dashboard."
                  : "Filter by budget, city, locality, and gender to discover recently confirmed houses and hostel beds with clear upfront costs and zero brokerage."}
              </p>
            </div>
            <Link
              href={isOwner ? "/dashboard/owner" : "/search"}
              className="shrink-0 rounded-full bg-[#FAF8F4] px-6 py-3 text-sm font-semibold text-[#193B32] hover:bg-[#EFEAE0] transition-colors"
            >
              {isOwner ? "Open Owner Dashboard" : "Browse available homes"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4DDD0] bg-[#F6F2EA] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#767B73] sm:flex-row sm:px-6">
          <p>Side Street — Rental Home Discovery Platform</p>
          <p>Direct tenant &amp; owner connection · No brokers</p>
        </div>
      </footer>
    </div>
  );
}
