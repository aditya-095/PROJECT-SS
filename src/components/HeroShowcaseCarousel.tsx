"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { HouseCardIllustration, type HouseTone } from "@/components/HouseIllustration";
import { formatINR } from "@/lib/listings";

export interface HeroSlideItem {
  id: string;
  href: string;
  imageUrl: string | null;
  fallbackTone: HouseTone;
  isLive: boolean;
  badgeText: string;
  tagText: string;
  subtitle: string;
  title: string;
  monthlyRent: number;
  initialAmount: number;
}

export function HeroShowcaseCarousel({ slides }: { slides: HeroSlideItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  const current = slides[activeIndex % count];

  function goPrev(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function goNext(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % count);
  }

  function goTo(index: number, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex(index);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (start === null || end === null) return;
    const delta = start - end;
    if (Math.abs(delta) > 40) {
      setActiveIndex((prev) =>
        delta > 0 ? (prev + 1) % count : (prev - 1 + count) % count
      );
    }
  }

  const showImage =
    Boolean(current.imageUrl) && !failedImages[current.id];

  return (
    <div
      className="relative mx-auto max-w-md lg:max-w-none select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Link
        href={current.href}
        className="group relative block overflow-hidden rounded-3xl border border-[#E4DDD0] bg-[#DCD6CA] shadow-[0_18px_40px_-20px_rgba(25,59,50,0.18)]"
      >
        <div className="relative h-[370px] sm:h-[410px] w-full overflow-hidden">
          {showImage && current.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.imageUrl}
              alt={current.title}
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [current.id]: true }))
              }
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <HouseCardIllustration
              tone={current.fallbackTone}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}

          {/* Subtle bottom gradient for contrast when real photo is displayed */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
        </div>

        {/* Top-left tag pill */}
        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white/95 px-3 py-1 text-[11px] font-medium text-[#1C201D] shadow-sm backdrop-blur-sm">
          <span>{current.tagText}</span>
        </div>

        {/* Top-right availability pill */}
        <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white/95 px-3.5 py-1 text-xs font-medium text-[#193B32] shadow-sm backdrop-blur-sm">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#193B32]" />
          <span>{current.badgeText}</span>
        </div>

        {/* Left / Right Manual Slide Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous property slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD0] bg-white/90 text-[#1C201D] shadow-sm hover:bg-white transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next property slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD0] bg-white/90 text-[#1C201D] shadow-sm hover:bg-white transition-colors cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        {/* Bottom-left Floating Property Card */}
        <div className="absolute bottom-4 left-4 right-28 sm:right-auto sm:max-w-xs rounded-2xl border border-[#E4DDD0] bg-white/95 px-4 py-3.5 shadow-md backdrop-blur-sm transition-colors group-hover:border-[#193B32]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#767B73] line-clamp-1">
            {current.subtitle}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1C201D] line-clamp-1">
            {current.title}
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-serif text-2xl font-medium text-[#1C201D]">
              {formatINR(current.monthlyRent)}
            </span>
            <span className="text-[11px] text-[#767B73]">/ month</span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#2E6F57] group-hover:underline">
            Initial {formatINR(current.initialAmount)} ·{" "}
            {current.isLive ? "View property →" : "Browse homes →"}
          </p>
        </div>

        {/* Bottom-right Slide Dots & Counter */}
        <div className="absolute bottom-5 right-4 flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white/90 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={(e) => goTo(idx, e)}
              aria-label={`Show slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === activeIndex
                  ? "w-5 bg-[#193B32]"
                  : "w-2 bg-[#CFC7B8] hover:bg-[#8E958D]"
              }`}
            />
          ))}
        </div>
      </Link>
    </div>
  );
}
