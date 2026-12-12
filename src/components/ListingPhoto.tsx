"use client";

import { useState } from "react";
import { HouseCardIllustration } from "@/components/HouseIllustration";
import { pickIllustrationTone } from "@/lib/listings";

export function ListingPhoto({
  src,
  alt,
  listingId,
  className = "h-full w-full object-cover",
}: {
  src?: string | null;
  alt: string;
  listingId: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <HouseCardIllustration
        tone={pickIllustrationTone(listingId)}
        className={className}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
