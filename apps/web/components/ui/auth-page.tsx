"use client";

import { useState, type ComponentProps, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AppleIcon, AtSignIcon, ChevronLeftIcon, Grid2x2PlusIcon, LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "./button";
import { Input } from "./input";

export function AuthPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Sign in failed");
      router.push("/app/builder");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed");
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

    <section className="relative flex min-h-screen flex-col justify-center overflow-hidden p-5 sm:p-8">
      <div aria-hidden className="absolute inset-0 -z-0 opacity-70"><div className="absolute -right-36 -top-96 h-[80rem] w-[35rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(27,72,232,.08),rgba(27,72,232,.015)_55%,transparent_75%)]"/><div className="absolute -bottom-80 -left-40 h-[45rem] w-[45rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(18,49,158,.06),transparent_70%)]"/></div>
      <Button variant="ghost" className="absolute left-5 top-6 z-20" asChild><Link href="/"><ChevronLeftIcon className="me-2 size-4"/>Home</Link></Button>
      <div className="relative z-10 mx-auto w-full max-w-sm space-y-5">
        <div className="flex items-center gap-2 lg:hidden"><span className="grid size-9 place-items-center rounded-full bg-[#1b48e8] text-white"><Grid2x2PlusIcon className="size-5"/></span><p className="text-xl font-semibold">Autera</p></div>
        <div className="space-y-1"><p className="text-xs font-semibold uppercase tracking-[.15em] text-[#1b48e8]">Mission Control</p><h1 className="text-3xl font-bold tracking-tight text-[#111216]">Welcome back</h1><p className="text-base text-[#6d7077]">Sign in to your Autera organization.</p></div>

        <div className="space-y-2">
          <Button type="button" size="lg" variant="outline" className="w-full justify-between" disabled><span className="flex items-center"><GoogleIcon className="me-2 size-4"/>Continue with Google</span><small className="text-[11px] font-normal text-[#8b8d93]">Not configured</small></Button>
          <Button type="button" size="lg" variant="outline" className="w-full justify-between" disabled><span className="flex items-center"><AppleIcon className="me-2 size-4"/>Continue with Apple</span><small className="text-[11px] font-normal text-[#8b8d93]">Not configured</small></Button>
          <Button type="button" size="lg" className="w-full" asChild><a href="/api/v1/auth/github"><GithubIcon className="me-2 size-4"/>Continue with GitHub</a></Button>
        </div>

        <AuthSeparator/>

        <form className="space-y-3" onSubmit={(event)=>{void submit(event);}}>
          <div><label className="mb-1.5 block text-sm font-medium text-[#383a40]" htmlFor="login-email">Work email</label><div className="relative"><Input id="login-email" name="email" placeholder="you@company.com" className="peer ps-10" type="email" autoComplete="email" required/><AtSignIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/></div></div>
          <div><label className="mb-1.5 block text-sm font-medium text-[#383a40]" htmlFor="login-password">Password</label><div className="relative"><Input id="login-password" name="password" placeholder="Your password" className="peer ps-10" type="password" autoComplete="current-password" required/><LockKeyholeIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[#8b8d93]" aria-hidden="true"/></div></div>
          {error&&<div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy?"Signing in…":"Continue with email"}</Button>
        </form>

        <p className="text-center text-sm text-[#6d7077]">New to Autera? <Link href="/signup" className="font-semibold text-[#1b48e8] hover:underline">Create an account</Link></p>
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

function AuthSeparator() { return <div className="flex w-full items-center justify-center"><div className="h-px w-full bg-[#e1e2e5]"/><span className="px-3 text-xs font-medium text-[#92949a]">OR</span><div className="h-px w-full bg-[#e1e2e5]"/></div>; }

const GoogleIcon = (props: ComponentProps<"svg">) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M12.479 14.265v-3.279h11.049c.108.571.164 1.247.164 1.979 0 2.46-.672 5.502-2.84 7.669C18.744 22.829 16.051 24 12.483 24 5.869 24 .308 18.613.308 12S5.869 0 12.483 0c3.659 0 6.265 1.436 8.223 3.307L18.392 5.62c-1.404-1.317-3.307-2.341-5.913-2.341C7.65 3.279 3.873 7.171 3.873 12s3.777 8.721 8.606 8.721c3.132 0 4.916-1.258 6.059-2.401.927-.927 1.537-2.251 1.777-4.059l-7.836.004Z"/></svg>;
const GithubIcon = (props: ComponentProps<"svg">) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.28-5.27-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18A10.97 10.97 0 0 1 12 6.13c.98 0 1.95.13 2.87.39 2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.71 5.38-5.29 5.67.42.36.79 1.07.79 2.16v3.26c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"/></svg>;
