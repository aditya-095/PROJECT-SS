"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { HouseCardIllustration } from "@/components/HouseIllustration";
import { OtpVerificationStep } from "@/components/OtpVerificationStep";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    null
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.requiresVerification && data.email) {
          setPendingVerifyEmail(data.email);
          return;
        }
        setError(data.error || "Invalid email or password");
        return;
      }

      const fallback =
        data.user?.role === "OWNER" ? "/dashboard/owner" : "/dashboard/tenant";
      router.push(nextPath || fallback);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (pendingVerifyEmail) {
    return (
      <OtpVerificationStep
        email={pendingVerifyEmail}
        nextPath={nextPath}
        onBack={() => {
          setPendingVerifyEmail(null);
          setError("");
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 space-y-4">
      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      <label className="block">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
          Email address
        </span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
        />
      </label>

      <label className="block">
        <div className="flex items-center justify-between">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Password
          </span>
          <Link
            href={
              email.trim()
                ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                : "/forgot-password"
            }
            className="text-xs font-medium text-[#193B32] underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-full bg-[#193B32] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
      >
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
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
            href="/signup"
            className="text-sm font-medium text-[#193B32] hover:underline"
          >
            Create account
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white shadow-[0_14px_40px_-15px_rgba(25,59,50,0.12)] md:grid-cols-12">
          <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-[#EFEAE0] p-8 border-r border-[#E4DDD0]">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5E645D]">
                Welcome Back
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-[#1C201D]">
                Honest homes, direct owners.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5E645D]">
                Sign in to manage your booking requests or keep your property
                availability up to date.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#DDD5C7]">
              <HouseCardIllustration tone="forest" className="w-full h-auto" />
            </div>
          </div>

          <div className="p-7 sm:p-10 md:col-span-7">
            <h1 className="font-serif text-3xl font-medium text-[#1C201D]">
              Sign in to Side Street
            </h1>
            <p className="mt-1.5 text-sm text-[#5E645D]">
              New here?{" "}
              <Link
                href="/signup"
                className="font-semibold text-[#193B32] underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>

            <Suspense fallback={<div className="mt-6 text-sm text-[#767B73]">Loading form...</div>}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
