"use client";

import { DEMO_CREDENTIALS, useAuth } from "@/lib/auth-context";
import {
    BookOpenText,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    ShieldCheck,
    User as UserIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [username, setUsername] = useState("owner");
  const [password, setPassword] = useState("demo");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username, password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side — brand panel */}
      <div className="hidden lg:flex lg:flex-1 relative overflow-hidden bg-surface border-r border-border">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-700 shadow-glow">
              <BookOpenText className="h-6 w-6 text-bg" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display text-2xl font-bold">BookKeeping</p>
              <p className="text-xs uppercase tracking-[0.25em] text-primary/80">
                Shop Suite
              </p>
            </div>
          </div>

          <div className="space-y-8 max-w-lg">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-primary/80 mb-3">
                Principal-grade ledger system
              </p>
              <h2 className="font-display text-5xl font-bold leading-tight">
                Inventory and double-entry
                <span className="text-primary"> in one quiet place.</span>
              </h2>
              <p className="mt-5 text-text-secondary leading-relaxed">
                ACID-compliant transactions, immutable ledger trails, and
                role-gated workflows — built for shops that take their books
                seriously.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Active SKUs", value: "1,823" },
                { label: "Daily Txns", value: "240+" },
                { label: "Uptime SLA", value: "99.95%" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="surface-2 p-4 border border-border"
                >
                  <p className="font-display text-2xl font-bold tabular">
                    {s.value}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-text-muted mt-1">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-success" />
            SOC 2 · GDPR · PCI-aware
          </div>
        </div>
      </div>

      {/* Right side — login form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md fade-in">
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-700 shadow-glow">
              <BookOpenText className="h-5 w-5 text-bg" strokeWidth={2.5} />
            </div>
            <p className="font-display text-2xl font-bold">BookKeeping</p>
          </div>

          <p className="text-xs uppercase tracking-[0.2em] text-primary mb-2">
            Welcome back
          </p>
          <h1 className="font-display text-3xl font-bold mb-1">Sign in</h1>
          <p className="text-sm text-text-secondary mb-8">
            Use any demo username with password{" "}
            <code className="rounded bg-card-2 px-1.5 py-0.5 text-xs">
              demo
            </code>
            .
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label">Username</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input pl-10 h-11"
                  placeholder="owner"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input pl-10 pr-10 h-11"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  {show ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full h-11 text-sm"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-xs uppercase tracking-wider text-text-muted mb-3">
              Quick login
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_CREDENTIALS.map((c) => (
                <button
                  key={c.username}
                  onClick={() => {
                    setUsername(c.username);
                    setPassword("demo");
                  }}
                  className="text-left rounded-lg border border-border bg-card-2 px-3 py-2 hover:border-primary/40 hover:bg-card transition-colors"
                >
                  <p className="text-sm font-semibold capitalize">
                    {c.username}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-text-muted">
                    {c.roles[0]}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
