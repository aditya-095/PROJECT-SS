"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function BookingRequestForm({
  listingId,
  hasActiveBooking,
}: {
  listingId: string;
  hasActiveBooking: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="rounded-2xl border border-[#CDE0D5] bg-[#E6EFE9] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#193B32]">
          <CheckCircle2 className="h-5 w-5" />
          <p className="text-sm font-semibold">Booking request sent!</p>
        </div>
        <p className="text-xs leading-relaxed text-[#254A3E]">
          The owner has been notified and has 24 hours to confirm or decline.
          Their phone and WhatsApp will unlock as soon as they confirm.
        </p>
        <Link
          href="/dashboard/tenant"
          className="inline-flex rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
        >
          View my booking request &rarr;
        </Link>
      </div>
    );
  }

  if (hasActiveBooking) {
    return (
      <div className="rounded-2xl border border-[#E5D6B8] bg-[#F4ECDB] p-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#6E511E]">
          You already have an active booking request
        </p>
        <p className="text-xs leading-relaxed text-[#7A5E2C]">
          Side Street allows one active booking request per tenant at a time.
          Check your request status or wait for the 24-hour window to complete.
        </p>
        <Link
          href="/dashboard/tenant"
          className="inline-flex rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24]"
        >
          Go to my bookings
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          message: message.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send booking request");
        return;
      }
      setSent(true);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-3.5 py-2.5 text-xs text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      <label className="block">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
          Note to Owner (optional)
        </span>
        <textarea
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Move-in date, college/workplace, or questions..."
          className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] px-3.5 py-2.5 text-xs text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
        />
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#193B32] py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Sending request..." : "Send booking request"}
      </button>
    </form>
  );
}
