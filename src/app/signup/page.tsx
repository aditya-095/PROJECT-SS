"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { OtpVerificationStep } from "@/components/OtpVerificationStep";

function SignupForm() {
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "OWNER" ? "OWNER" : "TENANT";

  const [role, setRole] = useState<"TENANT" | "OWNER">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"BOYS" | "GIRLS">("BOYS");
  const [phone, setPhone] = useState("");
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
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
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          gender: role === "TENANT" ? gender : null,
          phone,
          whatsapp: sameWhatsapp ? phone : whatsapp,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account");
        return;
      }

      setPendingVerifyEmail(data.email || email);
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
        onBack={() => {
          setPendingVerifyEmail(null);
          setError("");
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      {/* Role Selector */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
          I am signing up as a
        </span>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("TENANT")}
            className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              role === "TENANT"
                ? "border-[#193B32] bg-[#E6EFE9]"
                : "border-[#E4DDD0] bg-[#FAF8F4] hover:border-[#193B32]/40"
            }`}
          >
            <p className="text-sm font-semibold text-[#1C201D]">Tenant</p>
            <p className="mt-0.5 text-xs text-[#5E645D]">
              Search homes &amp; send booking requests
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("OWNER")}
            className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              role === "OWNER"
                ? "border-[#193B32] bg-[#E6EFE9]"
                : "border-[#E4DDD0] bg-[#FAF8F4] hover:border-[#193B32]/40"
            }`}
          >
            <p className="text-sm font-semibold text-[#1C201D]">Property Owner</p>
            <p className="mt-0.5 text-xs text-[#5E645D]">
              List houses or hostel beds directly
            </p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Full Name
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Sharma"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Email Address
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>
      </div>

      {role === "TENANT" ? (
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Gender (for listing rules)
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setGender("BOYS")}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                gender === "BOYS"
                  ? "border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                  : "border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D]"
              }`}
            >
              Male (Boys listings)
            </button>
            <button
              type="button"
              onClick={() => setGender("GIRLS")}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                gender === "GIRLS"
                  ? "border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                  : "border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D]"
              }`}
            >
              Female (Girls listings)
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Phone Number
          </span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
            Password (min 8 chars)
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
          />
        </label>
      </div>

      <div className="space-y-2">
        <label className="inline-flex items-center gap-2 text-xs text-[#5E645D] cursor-pointer">
          <input
            type="checkbox"
            checked={sameWhatsapp}
            onChange={(e) => setSameWhatsapp(e.target.checked)}
            className="h-4 w-4 rounded border-[#D2C9B8] accent-[#193B32]"
          />
          <span>My WhatsApp number is the same as my phone number</span>
        </label>

        {!sameWhatsapp ? (
          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#767B73]">
              WhatsApp Number
            </span>
            <input
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+91 9876543210"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white transition-colors"
            />
          </label>
        ) : null}
      </div>

      <p className="text-xs text-[#767B73]">
        Contact numbers stay private and are shared only after a booking request
        is confirmed.
      </p>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-[#193B32] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
      >
        {loading ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

export default function SignupPage() {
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

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-2xl rounded-3xl border border-[#E4DDD0] bg-white p-7 sm:p-10 shadow-[0_14px_40px_-15px_rgba(25,59,50,0.1)]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#767B73]">
            Get Started
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1C201D]">
            Create your Side Street account
          </h1>
          <p className="mt-1.5 text-sm text-[#5E645D]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#193B32] underline-offset-4 hover:underline"
            >
              Sign in here
            </Link>
          </p>

          <Suspense fallback={<div className="mt-6 text-sm text-[#767B73]">Loading form...</div>}>
            <SignupForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
