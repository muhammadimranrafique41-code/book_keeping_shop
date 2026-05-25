"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { SYSTEM_USERS } from "@/lib/mock-data";
import {
    Check,
    Mail,
    Search,
    Shield,
    ShieldCheck,
    UserPlus,
    X,
} from "lucide-react";
import { useState } from "react";

const PERMISSIONS = [
  { label: "Create / edit items", roles: ["owner", "manager"] },
  { label: "Soft-delete items", roles: ["owner"] },
  { label: "Adjust stock", roles: ["owner", "manager"] },
  { label: "Create sale transaction", roles: ["owner", "manager", "cashier"] },
  { label: "Confirm transactions", roles: ["owner", "manager"] },
  { label: "Void transactions", roles: ["owner"] },
  { label: "View ledger", roles: ["owner", "manager", "auditor"] },
  { label: "Manual journal entry", roles: ["owner"] },
  { label: "User management", roles: ["owner"] },
  { label: "View reports", roles: ["owner", "manager", "auditor"] },
];

const ROLE_TONE: Record<string, "primary" | "info" | "success" | "warning"> = {
  owner: "primary",
  manager: "info",
  cashier: "success",
  auditor: "warning",
};

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const filtered = SYSTEM_USERS.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppShell
      title="Users"
      subtitle="Manage team members, roles, and permissions"
      requireRoles={["owner"]}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: "Total Users",
            value: SYSTEM_USERS.length,
            tone: "text-text-primary",
          },
          {
            label: "Active",
            value: SYSTEM_USERS.filter((u) => u.status === "active").length,
            tone: "text-success",
          },
          {
            label: "Owners",
            value: SYSTEM_USERS.filter((u) => u.roles.includes("owner")).length,
            tone: "text-primary",
          },
          {
            label: "Multi-role",
            value: SYSTEM_USERS.filter((u) => u.roles.length > 1).length,
            tone: "text-secondary-400",
          },
        ].map((s) => (
          <div key={s.label} className="surface p-4">
            <p className="text-xs uppercase tracking-wider text-text-muted">
              {s.label}
            </p>
            <p
              className={cn(
                "font-display text-2xl font-bold tabular mt-1",
                s.tone,
              )}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Section
          title={`Team members (${filtered.length})`}
          bodyClassName="p-0"
          className="xl:col-span-2"
          action={
            <button
              onClick={() => setShowInvite(true)}
              className="btn-primary text-sm"
            >
              <UserPlus className="h-4 w-4" />
              Invite User
            </button>
          }
        >
          <div className="p-4 border-b border-border bg-card-2/30">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team members…"
                className="input pl-10 h-10"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
                  <th className="table-cell">User</th>
                  <th className="table-cell">Roles</th>
                  <th className="table-cell">Status</th>
                  <th className="table-cell">Last Login</th>
                  <th className="table-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-border/60 hover:bg-card-2/40 transition-colors"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-bg"
                          style={{ backgroundColor: u.avatarColor }}
                        >
                          {u.fullName
                            .split(" ")
                            .map((p) => p[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <StatusBadge
                            key={r}
                            tone={ROLE_TONE[r] || "muted"}
                            dot={false}
                          >
                            {r}
                          </StatusBadge>
                        ))}
                      </div>
                    </td>
                    <td className="table-cell">
                      <StatusBadge
                        tone={
                          u.status === "active"
                            ? "success"
                            : u.status === "inactive"
                              ? "muted"
                              : "danger"
                        }
                      >
                        {u.status}
                      </StatusBadge>
                    </td>
                    <td className="table-cell text-xs text-text-secondary tabular">
                      {u.lastLogin}
                    </td>
                    <td className="table-cell text-right">
                      <button className="btn-ghost text-xs h-8 px-3">
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section
          title="Permission Matrix"
          subtitle="Capabilities by role"
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-text-muted border-b border-border">
                  <th className="table-cell text-left">Capability</th>
                  {["owner", "manager", "cashier", "auditor"].map((r) => (
                    <th
                      key={r}
                      className="px-2 py-3 text-center capitalize"
                    >
                      <Shield className="h-3 w-3 mx-auto mb-1 text-primary" />
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((p) => (
                  <tr
                    key={p.label}
                    className="border-b border-border/60 hover:bg-card-2/40"
                  >
                    <td className="table-cell text-text-secondary">
                      {p.label}
                    </td>
                    {["owner", "manager", "cashier", "auditor"].map((r) => (
                      <td key={r} className="px-2 py-2.5 text-center">
                        {p.roles.includes(r) ? (
                          <Check className="h-3.5 w-3.5 text-success mx-auto" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-text-muted/40 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>

      {showInvite && <InviteModal onClose={() => setShowInvite(false)} />}
    </AppShell>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const [roles, setRoles] = useState<string[]>(["cashier"]);

  const toggle = (r: string) =>
    setRoles((rs) =>
      rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r],
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg surface fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/15 p-2 ring-1 ring-primary/30">
              <UserPlus className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted">
                Invite member
              </p>
              <h3 className="font-display text-lg font-semibold">
                Add a new user
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
          }}
          className="p-6 space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Full Name</label>
              <input className="input h-10" placeholder="Jane Doe" required />
            </div>
            <div>
              <label className="label">Username</label>
              <input
                className="input h-10 font-mono"
                placeholder="jane.doe"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="email"
                className="input pl-10 h-10"
                placeholder="jane.doe@bks.shop"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Roles</label>
            <div className="grid grid-cols-2 gap-2">
              {["owner", "manager", "cashier", "auditor"].map((r) => {
                const active = roles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggle(r)}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm capitalize transition",
                      active
                        ? "border-primary/60 bg-primary/10 text-primary"
                        : "border-border bg-card-2 text-text-secondary hover:border-border-2",
                    )}
                  >
                    {r}
                    {active ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <Shield className="h-4 w-4" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Mail className="h-4 w-4" />
              Send Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
