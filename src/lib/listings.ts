import type {
  Furnishing,
  Gender,
  HouseCategory,
  ListingStatus,
  ListingType,
} from "@prisma/client";
import type { HouseTone } from "@/components/HouseIllustration";

export const AVAILABILITY_WINDOW_DAYS = 15;

export function getAvailabilityCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - AVAILABILITY_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export function isListingStale(
  lastConfirmedAt: Date | string,
  now: Date = new Date()
): boolean {
  const confirmedDate =
    typeof lastConfirmedAt === "string"
      ? new Date(lastConfirmedAt)
      : lastConfirmedAt;
  return confirmedDate.getTime() < getAvailabilityCutoff(now).getTime();
}

export function getDaysSinceConfirmation(
  lastConfirmedAt: Date | string,
  now: Date = new Date()
): number {
  const confirmedDate =
    typeof lastConfirmedAt === "string"
      ? new Date(lastConfirmedAt)
      : lastConfirmedAt;
  const diffMs = Math.max(0, now.getTime() - confirmedDate.getTime());
  return Math.floor(diffMs / (24 * 60 * 60 * 1000));
}

export function formatRelativeConfirmation(
  lastConfirmedAt: Date | string,
  now: Date = new Date()
): string {
  const days = getDaysSinceConfirmation(lastConfirmedAt, now);
  if (days > AVAILABILITY_WINDOW_DAYS) {
    return "Confirmation needed";
  }
  if (days === 0) return "Confirmed today";
  if (days === 1) return "Confirmed 1 day ago";
  return `Confirmed ${days} days ago`;
}

export function getInitialMoveInAmount(listing: {
  monthlyRent: number;
  securityDeposit: number;
  maintenance: number;
}): number {
  return listing.monthlyRent + listing.securityDeposit + listing.maintenance;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export const HOUSE_CATEGORY_LABELS: Record<HouseCategory, string> = {
  ONE_BHK: "1 BHK",
  TWO_BHK: "2 BHK",
  STUDIO: "Studio",
  SINGLE_ROOM: "Single room",
  PG_HOSTEL: "Hostel / PG",
};

export const FURNISHING_LABELS: Record<Furnishing, string> = {
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-furnished",
  UNFURNISHED: "Unfurnished",
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  WHOLE_HOUSE: "Whole house",
  HOSTEL_BED: "Hostel bed",
};

export const GENDER_LABELS: Record<Gender, string> = {
  BOYS: "Boys",
  GIRLS: "Girls",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  AVAILABLE: "Available",
  RENTED: "Rented",
  HIDDEN: "Hidden",
};

const TONES: HouseTone[] = ["sage", "forest", "ochre", "slate"];

export function pickIllustrationTone(seed: string): HouseTone {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return TONES[hash % TONES.length];
}
