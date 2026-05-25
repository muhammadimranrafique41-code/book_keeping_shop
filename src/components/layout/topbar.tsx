"use client";

import { useAuth } from "@/lib/auth-context";
import {
    Bell,
    Cloud,
    CloudOff,
    Command,
    LogOut,
    Menu,
    Search,
    Settings
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface TopbarProps {
  title: string;
  subtitle?: string;
  onOpenMenu?: () => void;
}

export function Topbar({ title, subtitle, onOpenMenu }: TopbarProps) {
  const { user, logout, liveMode } = useAuth();
  const router = useRouter();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-bg/80 backdrop-blur-xl border-b border-border">
      <div className="flex items-center gap-4 px-4 sm:px-6 lg:px-8 h-16">
        <button
          onClick={onOpenMenu}
          className="lg:hidden text-text-secondary hover:text-text-primary"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden md:block">
          <h1 className="font-display text-xl font-semibold text-text-primary leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-text-secondary">{subtitle}</p>
          )}
        </div>

        <div className="flex-1 max-w-md ml-auto">
          <div className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="search"
              placeholder="Search SKU, txn, account…"
              className="input pl-9 pr-16 h-10"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-0.5 rounded border border-border bg-bg/80 px-1.5 py-0.5 text-[10px] font-medium text-text-muted">
              <Command className="h-3 w-3" />K
            </kbd>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            title={
              liveMode
                ? "Connected to live API"
                : "Demo mode — set NEXT_PUBLIC_API_URL to connect"
            }
            className={
              liveMode
                ? "hidden sm:inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-success"
                : "hidden sm:inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary"
            }
          >
            {liveMode ? (
              <Cloud className="h-3 w-3" />
            ) : (
              <CloudOff className="h-3 w-3" />
            )}
            {liveMode ? "Live" : "Demo"}
          </span>

          <button
            className="relative rounded-lg p-2 text-text-secondary hover:bg-card-2 hover:text-text-primary transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-bg" />
          </button>

          {user && (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-border bg-card-2 px-2 py-1.5 hover:border-border-2 transition-colors"
              >
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-bg"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.fullName
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="hidden sm:block text-left leading-tight pr-1">
                  <p className="text-xs font-semibold text-text-primary">
                    {user.fullName}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-text-muted">
                    {user.roles[0]}
                  </p>
                </div>
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card shadow-2xl z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-border">
                      <p className="text-sm font-semibold text-text-primary">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-text-secondary truncate">
                        {user.email}
                      </p>
                    </div>
                    <button className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-secondary hover:bg-card-2 hover:text-text-primary transition-colors">
                      <Settings className="h-4 w-4" />
                      Account Settings
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        router.push("/login");
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-danger hover:bg-danger/10 transition-colors border-t border-border"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
