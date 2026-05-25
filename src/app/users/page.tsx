"use client";

import type { CreateUserDto } from "@/api/userApi";
import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { useCreateUser, useUsers } from "@/hooks/useUsers";
import { cn } from "@/lib/cn";
import type { SystemUser } from "@/lib/mock-data";
import { useToast } from "@/lib/toast";
import {
    AlertTriangle,
    Check,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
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

type RoleName = SystemUser["roles"][number];

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const { data: users, isLoading, isError, error } = useUsers();

  const safeUsers = users ?? [];
  const filtered = safeUsers.filter(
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
            value: safeUsers.length,
            tone: "text-text-primary",
          },
          {
            label: "Active",
            value: safeUsers.filter((u) => u.status === "active").length,
            tone: "text-success",
          },
          {
            label: "Owners",
            value: safeUsers.filter((u) => u.roles.includes("owner")).length,
            tone: "text-primary",
          },
          {
            label: "Multi-role",
            value: safeUsers.filter((u) => u.roles.length > 1).length,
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

          {isError && (
            <div className="m-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                {error instanceof Error
                  ? error.message
                  : "Could not load users."}
              </span>
            </div>
          )}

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
                {isLoading && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-sm text-text-secondary"
                    >
                      <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                      Loading team…
                    </td>
                  </tr>
                )}
                {!isLoading && filtered.length === 0 && !isError && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-sm text-text-secondary"
                    >
                      No users match your search.
                    </td>
                  </tr>
                )}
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
                          <p className="text-sm font-semibold">{u.fullName}</p>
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
                  {(["owner", "manager", "cashier", "auditor"] as const).map(
                    (r) => (
                      <th
                        key={r}
                        className="px-2 py-3 text-center capitalize"
                      >
                        <Shield className="h-3 w-3 mx-auto mb-1 text-primary" />
                        {r}
                      </th>
                    ),
                  )}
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
                    {(["owner", "manager", "cashier", "auditor"] as const).map(
                      (r) => (
                        <td key={r} className="px-2 py-2.5 text-center">
                          {p.roles.includes(r) ? (
                            <Check className="h-3.5 w-3.5 text-success mx-auto" />
                          ) : (
                            <X className="h-3.5 w-3.5 text-text-muted/40 mx-auto" />
                          )}
                        </td>
                      ),
                    )}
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

// ── Invite modal ───────────────────────────────────────────────────────
const ROLE_OPTIONS: RoleName[] = ["owner", "manager", "cashier", "auditor"];

interface InviteForm {
  fullName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  roles: RoleName[];
}

const EMPTY_FORM: InviteForm = {
  fullName: "",
  username: "",
  email: "",
  password: "",
  phone: "",
  roles: ["cashier"],
};

function InviteModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<InviteForm>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { push } = useToast();
  const createUser = useCreateUser();

  const update = <K extends keyof InviteForm>(key: K, value: InviteForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleRole = (r: RoleName) =>
    setForm((f) => ({
      ...f,
      roles: f.roles.includes(r)
        ? f.roles.filter((x) => x !== r)
        : [...f.roles, r],
    }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // ── Client-side validation mirrors the backend Zod schema ──────────
    const username = form.username.trim();
    const email = form.email.trim();
    const fullName = form.fullName.trim();

    if (fullName.length < 2) {
      setFormError("Please enter the user's full name.");
      return;
    }
    if (!/^[a-z0-9._-]{3,50}$/i.test(username)) {
      setFormError(
        "Username must be 3–50 characters: letters, numbers, dot, dash, or underscore.",
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (form.roles.length === 0) {
      setFormError("Pick at least one role for this user.");
      return;
    }

    const dto: CreateUserDto = {
      fullName,
      username,
      email,
      password: form.password,
      phone: form.phone.trim() ? form.phone.trim() : null,
      roles: form.roles,
    };

    try {
      const created = await createUser.mutateAsync(dto);
      push({
        tone: "success",
        title: "User created",
        body: `${created.fullName} can now sign in as ${created.username}.`,
      });
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create user.";
      setFormError(message);
    }
  };

  const busy = createUser.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
        onClick={busy ? undefined : onClose}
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
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Full Name</label>
              <input
                value={form.fullName}
                onChange={(e) => update("fullName", e.target.value)}
                className="input h-10"
                placeholder="Jane Doe"
                required
                disabled={busy}
              />
            </div>
            <div>
              <label className="label">Username</label>
              <input
                value={form.username}
                onChange={(e) => update("username", e.target.value)}
                className="input h-10 font-mono"
                placeholder="jane.doe"
                autoComplete="off"
                required
                disabled={busy}
              />
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="input pl-10 h-10"
                placeholder="jane.doe@bks.shop"
                required
                disabled={busy}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Temporary Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  className="input pl-10 pr-10 h-10"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={busy}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <label className="label">Phone (optional)</label>
              <input
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                className="input h-10"
                placeholder="+1 555 0100"
                disabled={busy}
              />
            </div>
          </div>

          <div>
            <label className="label">Roles</label>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map((r) => {
                const active = form.roles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRole(r)}
                    disabled={busy}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm capitalize transition disabled:opacity-50",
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

          {formError && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              {busy ? "Creating…" : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
