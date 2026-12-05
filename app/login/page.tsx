"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Spinner } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { login, session, loading } = useAuth();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState<string | null>(null);
  const [busy,     setBusy]     = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace("/dashboard");
  }, [session, loading, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    setError(null);
    const err = await login(email, password);
    if (err) {
      setError(err);
      setBusy(false);
    } else {
      router.replace("/dashboard");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <Spinner className="w-8 h-8 border-white/20 border-t-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-danger items-center justify-center text-white text-2xl shadow-xl shadow-danger/40 mb-4">
            ✦
          </div>
          <h1 className="text-2xl font-bold text-white">SafeNaija Admin</h1>
          <p className="text-white/50 text-sm mt-1">Sign in to your admin account</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="card p-6 space-y-4 shadow-2xl">
          <div>
            <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="admin@safenaija.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="bg-danger-bg border border-danger-border rounded-lg px-3 py-2.5">
              <p className="text-danger text-sm">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !email || !password}
            className="btn-primary w-full h-11 flex items-center justify-center gap-2"
          >
            {busy ? <Spinner className="border-white/30 border-t-white" /> : "Sign in →"}
          </button>
        </form>

        <p className="text-center text-white/30 text-xs mt-6">
          SafeNaija Phase 1 · Ilorin Pilot · Admin only
        </p>
      </div>
    </div>
  );
}
