"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm({ showDevHint }: { showDevHint: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border p-8 space-y-5 rounded-[var(--radius-admin)]"
      >
        <div className="space-y-3">
          <img
            src="/brand/logo-fc.png"
            alt="Access Indonesia"
            width={238}
            height={81}
            className="h-10 w-auto object-contain"
          />
          <div className="space-y-1">
            <p className="editorial-eyebrow text-brand-navy">INTERNAL WORKSPACE</p>
            <h1 className="font-display text-2xl font-bold text-ink">
              Content Management System
            </h1>
            <p className="text-sm text-muted">
              Sign in with your administrator-issued credentials. Public registration is disabled.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 text-sm border border-error bg-[#fef2f2] text-ink rounded-[var(--radius-admin)]"
          >
            <strong className="text-error">Error: </strong>
            {error}
          </div>
        )}

        <div>
          <label htmlFor="cms-email" className="block text-sm font-semibold text-ink mb-1.5">
            Work email
          </label>
          <input
            id="cms-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@access-indonesia.local"
            className="w-full min-h-[44px] px-3.5 bg-canvas border border-border text-ink text-sm rounded-[var(--radius-admin)]"
          />
        </div>

        <div>
          <label htmlFor="cms-password" className="block text-sm font-semibold text-ink mb-1.5">
            Password
          </label>
          <input
            id="cms-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full min-h-[44px] px-3.5 bg-canvas border border-border text-ink text-sm rounded-[var(--radius-admin)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[46px] bg-ink text-canvas text-sm font-semibold hover:bg-brand disabled:opacity-60 transition-colors rounded-[var(--radius-admin)]"
        >
          {loading ? "Signing in..." : "Sign in to CMS"}
        </button>
      </form>

      {showDevHint && (
        <div className="bg-surface border border-border p-5 space-y-3 rounded-[var(--radius-admin)] text-xs">
          <p className="font-semibold text-ink uppercase tracking-wider">
            Development Role Accounts (Seeded)
          </p>
          <div className="grid grid-cols-1 gap-2">
            {[
              { role: "Super Admin", email: "admin@access-indonesia.local", pass: "AdminAccess2026!" },
              { role: "Editor", email: "editor@access-indonesia.local", pass: "EditorAccess2026!" },
              { role: "Reviewer", email: "reviewer@access-indonesia.local", pass: "ReviewerAccess2026!" },
              { role: "Sales", email: "sales@access-indonesia.local", pass: "SalesAccess2026!" },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="flex items-center justify-between gap-2 px-3 py-2 bg-canvas border border-border hover:border-ink text-left rounded-[6px]"
              >
                <span className="font-semibold text-ink">{acc.role}</span>
                <span className="text-muted truncate">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
