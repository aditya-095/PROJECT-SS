"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MailCheck, RefreshCw } from "lucide-react";

export function OtpVerificationStep({
  email,
  nextPath,
  onBack,
}: {
  email: string;
  nextPath?: string | null;
  onBack?: () => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setVerifying(true);

    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code");
        return;
      }

      const fallback =
        data.user?.role === "OWNER" ? "/dashboard/owner" : "/dashboard/tenant";
      router.push(nextPath || fallback);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function handleResend() {
    setError("");
    setInfo("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not resend code");
        return;
      }
      setInfo(data.message || "Fresh 6-digit code sent to your inbox.");
    } catch {
      setError("Network error while resending code.");
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={handleVerify} className="mt-6 space-y-5">
      <div className="rounded-2xl border border-[#CDE0D5] bg-[#EEF4F0] p-4 flex items-start gap-3">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#193B32]" />
        <div className="text-xs leading-relaxed text-[#254A3E]">
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-0.5">
            We sent a 6-digit verification code to{" "}
            <strong className="text-[#193B32]">{email}</strong>. Enter it below
            to activate your account.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      {info ? (
        <div className="rounded-xl border border-[#CDE0D5] bg-[#E6EFE9] px-4 py-3 text-sm text-[#193B32]">
          {info}
        </div>
      ) : null}

      <label className="block">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
          6-Digit Verification Code
        </span>
        <input
          type="text"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="123456"
          className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-4 py-3 text-center font-mono text-2xl font-semibold tracking-[0.35em] text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
        />
      </label>

      <button
        type="submit"
        disabled={verifying || code.length !== 6}
        className="w-full rounded-full bg-[#193B32] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
      >
        {verifying ? "Verifying..." : "Verify email & continue"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#5E645D]">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="inline-flex items-center gap-1.5 font-semibold text-[#193B32] hover:underline cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {resending ? "Sending..." : "Resend code"}
        </button>

        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="text-[#5E645D] hover:text-[#1C201D] underline-offset-4 hover:underline cursor-pointer"
          >
            Use a different email
          </button>
        ) : null}
      </div>
    </form>
  );
}
