"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`text-sm font-medium text-[#5E645D] hover:text-[#193B32] transition-colors cursor-pointer disabled:opacity-60 ${className}`}
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
