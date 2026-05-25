"use client";

import { useAuth, type Role } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MobileBottomNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

interface AppShellProps {
  title: string;
  subtitle?: string;
  requireRoles?: Role[];
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  requireRoles,
  children,
}: AppShellProps) {
  const { user, loading, hasRole } = useAuth();
  const router = useRouter();
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (requireRoles && !hasRole(...requireRoles)) {
      setDenied(true);
    }
  }, [user, loading, requireRoles, hasRole, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-text-secondary text-sm flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-dot" />
          Loading workspace…
        </div>
      </div>
    );
  }

  if (denied) {
    return (
      <div className="min-h-screen grid place-items-center px-6">
        <div className="surface max-w-md text-center p-10">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-danger/15 grid place-items-center text-danger font-bold">
            403
          </div>
          <h2 className="font-display text-2xl font-bold mb-2">
            Access restricted
          </h2>
          <p className="text-sm text-text-secondary mb-6">
            Your role doesn&apos;t have permission to view this section. Contact
            an owner if you need elevated access.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="btn-primary mx-auto"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar />
      <div className="lg:pl-60">
        <Topbar title={title} subtitle={subtitle} />
        <main className="px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1600px] mx-auto">
          {children}
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
