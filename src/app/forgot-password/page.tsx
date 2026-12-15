"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CheckCircle2, MailCheck, RefreshCw } from "lucide-react";
import { HouseCardIllustration } from "@/components/HouseIllustration";

type Step = "request" | "reset" | "done";

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function requestResetCode(targetEmail: string) {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not send reset code.");
    }
    return data;
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const data = await requestResetCode(email);
      setEmail(data.email || email.trim());
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setInfo("");
    setResending(true);

    try {
      const data = await requestResetCode(email);
      setInfo(data.message || "A fresh 6-digit reset code was sent to your inbox.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error while resending code."
      );
    } finally {
      setResending(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please enter the same password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset password.");
        return;
      }
      setStep("done");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <div className="mt-7 space-y-5">
        <div className="rounded-2xl border border-[#CDE0D5] bg-[#EEF4F0] p-5 flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#193B32]" />
          <div className="text-sm leading-relaxed text-[#254A3E]">
            <p className="font-semibold text-[#193B32]">Password updated</p>
            <p className="mt-1">
              Your password for <strong>{email}</strong> has been reset. You can
              now sign in with your new password.
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="block w-full rounded-full bg-[#193B32] px-5 py-3 text-center text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
        <div className="rounded-2xl border border-[#CDE0D5] bg-[#EEF4F0] p-4 flex items-start gap-3">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#193B32]" />
          <div className="text-xs leading-relaxed text-[#254A3E]">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-0.5">
              We sent a 6-digit reset code to{" "}
              <strong className="text-[#193B32]">{email}</strong>. Enter it below
              along with your new password.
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
            6-Digit Reset Code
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
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-4 py-2.5 text-center font-mono text-xl font-semibold tracking-[0.35em] text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            New Password
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Confirm New Password
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="mt-2 w-full rounded-full bg-[#193B32] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? "Updating password..." : "Reset password"}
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

          <button
            type="button"
            onClick={() => {
              setStep("request");
              setCode("");
              setError("");
              setInfo("");
            }}
            className="text-[#5E645D] hover:text-[#1C201D] underline-offset-4 hover:underline cursor-pointer"
          >
            Use a different email
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSendCode} className="mt-7 space-y-4">
      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      <label className="block">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
          Registered Email Address
        </span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@gmail.com"
          className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-full bg-[#193B32] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
      >
        {loading ? "Sending reset code..." : "Send 6-digit reset code"}
      </button>
    </form>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col">
      <header className="border-b border-[#E4DDD0] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#193B32] text-[#FAF8F4]">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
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
            <span className="font-serif text-base font-semibold tracking-[0.06em] text-[#193B32]">
              SIDE STREET
            </span>
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium text-[#193B32] hover:underline"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white shadow-[0_14px_40px_-15px_rgba(25,59,50,0.12)] md:grid-cols-12">
          <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-[#EFEAE0] p-8 border-r border-[#E4DDD0]">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5E645D]">
                Account Recovery
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-[#1C201D]">
                Back into your account in moments.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5E645D]">
                We will email a 6-digit verification code to your registered
                inbox so you can securely set a new password.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#DDD5C7]">
              <HouseCardIllustration tone="sage" className="w-full h-auto" />
            </div>
          </div>

          <div className="p-7 sm:p-10 md:col-span-7">
            <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-[#5E645D]">
              Remembered your password?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#193B32] underline-offset-4 hover:underline"
              >
                Back to sign in
              </Link>
            </p>

            <Suspense fallback={<div className="mt-6 text-sm text-[#767B73]">Loading form...</div>}>
              <ForgotPasswordForm />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
