"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AtSignIcon, ChevronLeftIcon, Grid2x2PlusIcon, LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "./button";
import { Input } from "./input";

export function AuthPage({ mode = "login" }: { mode?: "login" | "signup" }) {
  const signup = mode === "signup";
  const failure = signup ? "Account creation failed" : "Sign in failed";
  const router = useRouter();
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
      router.push(signup ? "/onboarding" : "/app/builder");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : failure);
    } finally {
      setBusy(false);
    }
  }

  return <main className="relative min-h-screen bg-white lg:grid lg:grid-cols-2 lg:overflow-hidden">
    <section className="relative hidden min-h-screen flex-col overflow-hidden border-r border-white/15 bg-[#12319e] p-10 text-white lg:flex" aria-label="About Autera">
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#07154b]/80 via-transparent to-transparent" />
      <div className="z-20 flex items-center gap-2"><span className="grid size-9 place-items-center rounded-full bg-white text-[#1b48e8]"><Grid2x2PlusIcon className="size-5" /></span><p className="text-xl font-semibold tracking-tight">Autera</p></div>
      <div className="z-20 mt-auto max-w-xl space-y-3"><p className="font-serif text-3xl font-light leading-tight tracking-tight">Every objective, action and release stays attributable to the factory that produced it.</p><p className="font-mono text-sm font-semibold text-white/65">AUTERA / CONTROL PLANE</p></div>
      <FloatingPaths position={1}/><FloatingPaths position={-1}/>
    </section>

    <section className="relative flex min-h-screen flex-col justify-center overflow-hidden px-5 pb-8 pt-20 sm:px-8">
      <div aria-hidden className="absolute inset-0 -z-0 opacity-70"><div className="absolute -right-36 -top-96 h-[80rem] w-[35rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(27,72,232,.08),rgba(27,72,232,.015)_55%,transparent_75%)]"/><div className="absolute -bottom-80 -left-40 h-[45rem] w-[45rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(18,49,158,.06),transparent_70%)]"/></div>
      <Button variant="ghost" className="absolute left-5 top-6 z-20" asChild><Link href="/"><ChevronLeftIcon className="me-2 size-4"/>Home</Link></Button>
      <div className="relative z-10 mx-auto w-full max-w-sm space-y-5">
        <div className="flex items-center gap-2 lg:hidden"><span className="grid size-9 place-items-center rounded-full bg-[#1b48e8] text-white"><Grid2x2PlusIcon className="size-5"/></span><p className="text-xl font-semibold">Autera</p></div>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#111216]">{signup ? "Create your account" : "Welcome back"}</h1>
          <p className="text-base text-[#6d7077]">{signup ? "Set up your Autera profile." : "Sign in to your Autera organization."}</p>
        </div>

        <form className="space-y-3" onSubmit={(event)=>{void submit(event);}}>
          {signup && <label className="block space-y-1.5 text-sm font-medium text-[#383a40]">
            <span>Full name</span>
            <Input name="name" required autoComplete="name" minLength={2} maxLength={100} />
          </label>}
          <div><label className="mb-1.5 block text-sm font-medium text-[#383a40]" htmlFor="login-email">Work email</label><div className="relative"><Input id="login-email" name="email" placeholder="you@company.com" className="peer ps-10" type="email" autoComplete="email" required/><AtSignIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/></div></div>
          {signup && <label className="block space-y-1.5 text-sm font-medium text-[#383a40]">
            <span>GitHub username <span className="font-normal text-[#6d7077]">(optional)</span></span>
            <Input name="githubUsername" placeholder="octocat" autoCapitalize="none" spellCheck={false}
              maxLength={39} pattern="[A-Za-z0-9]+(?:\x2d[A-Za-z0-9]+)*"
              title="Use letters, numbers, and single hyphens between them." />
          </label>}
          <div><label className="mb-1.5 block text-sm font-medium text-[#383a40]" htmlFor="login-password">Password</label><div className="relative"><Input id="login-password" name="password" placeholder={signup ? "At least 12 characters" : "Your password"} className="peer ps-10" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 12 : undefined} required/><LockKeyholeIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/></div></div>
          {error&&<div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{signup ? (busy ? "Creating account…" : "Create account") : (busy ? "Signing in…" : "Sign in")}</Button>
        </form>

        <p className="text-center text-sm text-[#6d7077]">{signup ? "Already have an account? " : "New to Autera? "}<Link href={signup ? "/login" : "/signup"} className="font-semibold text-[#1b48e8] hover:underline">{signup ? "Sign in" : "Create an account"}</Link></p>
        <p className="pt-3 text-sm leading-relaxed text-[#85878d]">By continuing, you agree to Autera&apos;s <Link href="/docs" className="underline underline-offset-4 hover:text-[#1b48e8]">usage policies</Link> and acknowledge its evidence and security model.</p>
      </div>
    </section>
  </main>;
}

function FloatingPaths({ position }: { position: number }) {
  const reducedMotion = useReducedMotion();
  const paths = Array.from({ length: 36 }, (_, index) => ({ id:index,d:`M-${380-index*5*position} -${189+index*6}C-${380-index*5*position} -${189+index*6} -${312-index*5*position} ${216-index*6} ${152-index*5*position} ${343-index*6}C${616-index*5*position} ${470-index*6} ${684-index*5*position} ${875-index*6} ${684-index*5*position} ${875-index*6}`,width:.5+index*.03 }));
  return <div className="pointer-events-none absolute inset-0"><svg className="h-full w-full text-white" viewBox="0 0 696 316" fill="none"><title>Animated engineering paths</title>{paths.map(path=><motion.path key={path.id} d={path.d} stroke="currentColor" strokeWidth={path.width} strokeOpacity={.08+path.id*.018} initial={reducedMotion?false:{pathLength:.3,opacity:.4}} animate={reducedMotion?undefined:{pathLength:1,opacity:[.18,.45,.18],pathOffset:[0,1,0]}} transition={reducedMotion?undefined:{duration:20+(path.id%8)*1.15,repeat:Number.POSITIVE_INFINITY,ease:"linear"}}/>)}</svg></div>;
}
