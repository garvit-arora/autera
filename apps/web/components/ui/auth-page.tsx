"use client";

import { useState, type FormEvent } from "react";
import { AtSignIcon, LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "./button";
import { Input } from "./input";

export function AuthPage({ mode = "login" }: { mode?: "login" | "signup" }) {
  const signup = mode === "signup";
  const failure = signup ? "Account creation failed" : "Sign in failed";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch(`/api/v1/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? failure);
      window.location.replace("/app/builder");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : failure);
    } finally {
      setBusy(false);
    }
  }

  return <main className="relative min-h-screen bg-black text-white lg:grid lg:grid-cols-2">
    <div aria-hidden="true" className="auth-artwork hidden lg:block" />

    <section className="auth-dark-panel relative flex min-h-screen flex-col justify-center px-5 pb-8 pt-20 sm:px-8">
      <div className="relative z-10 mx-auto w-full max-w-sm space-y-5">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">{signup ? "Create your account" : "Welcome back"}</h1>
          <p className="text-base text-white/75">{signup ? "Set up your Autera profile." : "Sign in to your Autera organization."}</p>
        </div>

        <form className="space-y-3" method="post" action={`/api/v1/auth/${mode}`} onSubmit={(event)=>{void submit(event);}}>
          {signup && <label className="block space-y-1.5 text-sm font-medium">
            <span>Full name</span>
            <Input name="name" required autoComplete="name" minLength={2} maxLength={100} />
          </label>}
          <div><label className="mb-1.5 block text-sm font-medium" htmlFor="login-email">Work email</label><Input id="login-email" name="email" placeholder="you@company.com" type="email" autoComplete="email" required/></div>
          {signup && <label className="block space-y-1.5 text-sm font-medium">
            <span>GitHub username <span className="font-normal text-white/70">(optional)</span></span>
            <span className="relative block">
              <Input name="githubUsername" placeholder="octocat" className="ps-10" autoCapitalize="none" spellCheck={false}
                maxLength={39} pattern="[A-Za-z0-9]+(?:\x2d[A-Za-z0-9]+)*"
                title="Use letters, numbers, and single hyphens between them." />
              <AtSignIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/>
            </span>
          </label>}
          <div><label className="mb-1.5 block text-sm font-medium" htmlFor="login-password">Password</label><div className="relative"><Input id="login-password" name="password" placeholder={signup ? "At least 12 characters" : "Your password"} className="ps-10" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 12 : undefined} required/><LockKeyholeIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/></div></div>
          {signup && <div className="flex items-start gap-2.5 text-sm leading-relaxed text-white/85">
            <input id="accept-policies" name="acceptedPolicies" value="yes" type="checkbox" required className="mt-1 size-4 shrink-0 accent-white"/>
            <div><label htmlFor="accept-policies">I agree to Autera&apos;s usage policies and acknowledge its evidence and security model.</label>{" "}<Link href="/docs#usage-policies" target="_blank" rel="noopener" className="text-white underline underline-offset-4">Read usage policies</Link></div>
          </div>}
          {error&&<div role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-100">{error}</div>}
          <Button type="submit" size="lg" variant="outline" className="auth-white-button w-full" disabled={busy}>{signup ? (busy ? "Creating account…" : "Create account") : (busy ? "Signing in…" : "Sign in")}</Button>
        </form>

        <p className="text-center text-sm text-white/75">{signup ? "Already have an account? " : "New to Autera? "}<Link href={signup ? "/login" : "/signup"} className="font-semibold text-white underline underline-offset-4">{signup ? "Sign in" : "Create an account"}</Link></p>
      </div>
    </section>
  </main>;
}
