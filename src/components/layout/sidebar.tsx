"use client";

import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";
import {
    BarChart3,
    BookOpenText,
    LayoutDashboard,
    Package,
    Receipt,
    ScrollText,
    ShieldCheck,
    Users,
    type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles?: ("owner" | "manager" | "cashier" | "auditor")[];
  badge?: string;
}

const NAV: NavItem[] = [
  { label: "Dashboard",    href: "/dashboard",    icon: LayoutDashboard },
  { label: "Inventory",    href: "/inventory",    icon: Package, badge: "4" },
  { label: "Transactions", href: "/transactions", icon: Receipt },
  { label: "Ledger",       href: "/ledger",       icon: ScrollText, roles: ["owner", "manager", "auditor"] },
  { label: "Reports",      href: "/reports",      icon: BarChart3, roles: ["owner", "manager", "auditor"] },
  { label: "Users",        href: "/users",        icon: Users, roles: ["owner"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, hasRole } = useAuth();

  return (
    <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col bg-surface/80 backdrop-blur-xl border-r border-border z-40">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-700 shadow-glow">
          <BookOpenText className="h-5 w-5 text-bg" strokeWidth={2.5} />
        </div>
        <div className="leading-tight">
          <p className="font-display text-base font-bold text-text-primary">
            BookKeeping
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-primary/80">
            Shop Suite
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
          Workspace
        </p>
        {NAV.map((item) => {
          if (item.roles && !hasRole(...item.roles)) return null;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors relative",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-text-secondary hover:bg-card-2 hover:text-text-primary",
              )}
            >
              {active && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary" />
              )}
              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active
                    ? "text-primary"
                    : "text-text-muted group-hover:text-text-primary",
                )}
                strokeWidth={2}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="rounded bg-danger/15 px-1.5 py-0.5 text-[10px] font-bold text-danger tabular">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User card */}
      {user && (
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-lg bg-card-2 px-3 py-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-bg text-sm"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.fullName
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-text-primary truncate">
                {user.fullName}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-text-muted truncate">
                {user.roles.join(" · ")}
              </p>
            </div>
            <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" />
          </div>
        </div>
      )}
    </aside>
  );
}

export const NAV_ITEMS = NAV;
