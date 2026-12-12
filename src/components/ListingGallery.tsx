"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { ListingPhoto } from "@/components/ListingPhoto";

export function ListingGallery({
  photos,
  title,
  listingId,
}: {
  photos: string[];
  title: string;
  listingId: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = photos.length;

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft" && count > 1) {
        setActiveIndex((prev) => (prev - 1 + count) % count);
      }
      if (e.key === "ArrowRight" && count > 1) {
        setActiveIndex((prev) => (prev + 1) % count);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, count]);

  if (count === 0) {
    return (
      <div className="overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white">
        <ListingPhoto
          src={null}
          alt={title}
          listingId={listingId}
          className="h-72 w-full object-cover"
        />
      </div>
    );
  }

  function goPrev(e?: React.MouseEvent) {
    e?.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function goNext(e?: React.MouseEvent) {
    e?.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % count);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (start === null || end === null || count <= 1) return;
    const delta = start - end;
    if (Math.abs(delta) > 40) {
      setActiveIndex((prev) =>
        delta > 0 ? (prev + 1) % count : (prev - 1 + count) % count
      );
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white">
        {/* Main Swipeable Slider */}
        <div
          className="relative h-72 sm:h-96 w-full bg-[#DCD6CA] cursor-zoom-in select-none"
          onClick={() => setLightboxOpen(true)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ListingPhoto
            src={photos[activeIndex]}
            alt={`${title} photo ${activeIndex + 1}`}
            listingId={listingId}
            className="h-full w-full object-cover"
          />

          {/* Top-right counter + expand hint */}
          <div className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white/90 px-3 py-1 text-xs font-medium text-[#1C201D] shadow-sm backdrop-blur-sm">
            <Expand className="h-3.5 w-3.5 text-[#193B32]" />
            <span>
              {activeIndex + 1} / {count}
            </span>
          </div>

          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD0] bg-white/90 text-[#1C201D] shadow-sm hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD0] bg-white/90 text-[#1C201D] shadow-sm hover:bg-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>

        {/* Thumbnail Strip */}
        {count > 1 ? (
          <div className="flex items-center gap-2 overflow-x-auto border-t border-[#EFEAE0] bg-[#FAF8F4] p-3">
            {photos.map((url, idx) => (
              <button
                key={`${url.slice(0, 20)}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "border-[#193B32] opacity-100"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                <ListingPhoto
                  src={url}
                  alt={`${title} thumbnail ${idx + 1}`}
                  listingId={listingId}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between text-white">
            <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium">
              {activeIndex + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen gallery"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative flex max-h-[82vh] max-w-5xl w-full items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[activeIndex]}
              alt={`${title} fullscreen ${activeIndex + 1}`}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain"
            />

            {count > 1 ? (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous fullscreen photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1C201D] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next fullscreen photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1C201D] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
