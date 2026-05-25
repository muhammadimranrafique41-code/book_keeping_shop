"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? "/dashboard" : "/login");
  }, [user, loading, router]);

  return (
    <div className="min-h-screen grid place-items-center">
      <div className="text-text-secondary text-sm flex items-center gap-3">
        <span className="h-2 w-2 rounded-full bg-primary animate-pulse-dot" />
        Initializing…
      </div>
    </div>
  );
}
