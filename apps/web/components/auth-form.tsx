"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(undefined);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`/api/v1/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Authentication failed");
      router.push(mode === "signup" ? "/onboarding" : "/app"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Authentication failed"); } finally { setBusy(false); }
  }
  return <form onSubmit={(event) => { void submit(event); }} className="auth-form">
    {mode === "signup" && <label>Name<input name="name" autoComplete="name" minLength={2} required placeholder="Ada Lovelace" /></label>}
    <label>Work email<input name="email" type="email" autoComplete="email" required placeholder="you@company.com" /></label>
    <label>Password<input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={12} required placeholder="12 characters minimum" /></label>
    {error && <div className="form-error" role="alert">{error}</div>}
    <button className="button" disabled={busy}>{busy ? "Working…" : mode === "signup" ? "Create account" : "Sign in"}</button>
    <div className="auth-divider"><span>or</span></div>
    <a className="button secondary" href="/api/v1/auth/github">Continue with GitHub</a>
    <p>{mode === "signup" ? <>Already have an account? <Link href="/login">Sign in</Link></> : <>New to Autera? <Link href="/signup">Create an account</Link></>}</p>
  </form>;
}
