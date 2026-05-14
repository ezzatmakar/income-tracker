import { useState } from "react";
import { api } from "../lib/api";
import type { User } from "../../shared/types";

type Mode = "login" | "signup";

export function Login({ onAuthed }: { onAuthed: (u: User) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await api.login(email, password)
          : await api.signup(email, password, displayName || undefined);
      onAuthed(res.user);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-slate-900 text-white">
            <BrandMark />
          </div>
          <div>
            <div className="text-base font-semibold text-slate-900">Incentive Tracker</div>
            <div className="text-xs text-slate-500">Your personal incentive portal</div>
          </div>
        </div>

        <h1 className="mb-1 text-xl font-semibold text-slate-900">
          {mode === "login" ? "Sign in" : "Create your account"}
        </h1>
        <p className="mb-5 text-sm text-slate-500">
          {mode === "login"
            ? "Welcome back. Sign in to your dashboard."
            : "Each account gets its own private portal."}
        </p>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <Field label="Display name (optional)">
              <input
                className="auth-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ezzat Malak"
              />
            </Field>
          )}
          <Field label="Email">
            <input
              type="email"
              required
              autoComplete="email"
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 8 characters" : ""}
            />
          </Field>

          {err && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-slate-500">
          {mode === "login" ? (
            <>
              No account?{" "}
              <button
                onClick={() => { setMode("signup"); setErr(null); }}
                className="font-medium text-slate-900 hover:underline"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have one?{" "}
              <button
                onClick={() => { setMode("login"); setErr(null); }}
                className="font-medium text-slate-900 hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`.auth-input { width: 100%; border: 1px solid rgb(226 232 240); border-radius: 0.5rem; padding: 0.5rem 0.625rem; font-size: 0.875rem; background: white; }
        .auth-input:focus { outline: none; border-color: rgb(15 23 42); box-shadow: 0 0 0 3px rgb(15 23 42 / 0.08); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M4 19V5m6 14V9m6 10V13m4 6H4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
