"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Phone, XCircle } from "lucide-react";

export function TokenRespondClient({
  token,
  action,
  listingTitle,
  tenantName,
}: {
  token: string;
  action: "confirm" | "decline";
  listingTitle: string;
  tenantName: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    decision: "CONFIRMED" | "DECLINED";
    tenantContact: { phone: string; whatsapp: string } | null;
  } | null>(null);

  async function handleConfirmAction() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/bookings/respond-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process this booking link.");
        return;
      }
      setResult({
        decision: data.decision,
        tenantContact: data.tenantContact,
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const isConfirmed = result.decision === "CONFIRMED";
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E6EFE9] text-[#193B32]">
          {isConfirmed ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : (
            <XCircle className="h-6 w-6 text-[#8F3D26]" />
          )}
        </div>
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
            {isConfirmed ? "Booking confirmed" : "Booking request declined"}
          </h1>
          <p className="mt-2 text-sm text-[#5E645D]">
            {isConfirmed
              ? `${tenantName} has been notified and your listing availability has been updated automatically.`
              : `The request from ${tenantName} for ${listingTitle} has been declined.`}
          </p>
        </div>

        {isConfirmed && result.tenantContact ? (
          <div className="rounded-2xl border border-[#CDE0D5] bg-[#EEF4F0] p-5 text-left space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#193B32]">
              Tenant Contact Details
            </p>
            <p className="flex items-center gap-2 text-sm font-medium text-[#1C201D]">
              <Phone className="h-4 w-4 text-[#193B32]" />
              Phone: {result.tenantContact.phone}
            </p>
            <p className="text-sm font-medium text-[#1C201D]">
              WhatsApp: {result.tenantContact.whatsapp}
            </p>
          </div>
        ) : null}

        <Link
          href="/dashboard/owner"
          className="inline-flex rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24]"
        >
          Go to Owner Dashboard
        </Link>
      </div>
    );
  }

  const isConfirmAction = action === "confirm";

  return (
    <div className="space-y-5 text-center">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
          Single-Use Booking Action
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1C201D]">
          {isConfirmAction
            ? `Confirm booking for ${tenantName}?`
            : `Decline booking from ${tenantName}?`}
        </h1>
        <p className="mt-2 text-sm text-[#5E645D]">
          Property: <strong className="text-[#1C201D]">{listingTitle}</strong>
        </p>
        <p className="mt-1 text-xs text-[#767B73]">
          {isConfirmAction
            ? "Confirming shares your phone & WhatsApp with the tenant and updates your listing availability immediately."
            : "Declining releases the tenant to book other properties."}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleConfirmAction}
          className={`rounded-full px-6 py-3 text-sm font-medium text-[#FAF8F4] transition-colors cursor-pointer disabled:opacity-60 ${
            isConfirmAction
              ? "bg-[#193B32] hover:bg-[#122B24]"
              : "bg-[#8F3D26] hover:bg-[#702d1a]"
          }`}
        >
          {busy
            ? "Processing..."
            : isConfirmAction
              ? "Confirm Booking"
              : "Decline Request"}
        </button>
        <Link
          href="/dashboard/owner"
          className="rounded-full border border-[#DDD5C7] bg-white px-5 py-3 text-sm font-medium text-[#5E645D] hover:text-[#1C201D]"
        >
          Open Dashboard
        </Link>
      </div>
    </div>
  );
}
