import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Create account" };
export default function SignupPage() { return <main className="grid min-h-screen place-items-center bg-[#f7f7f5] p-6"><div className="auth-box rounded-xl border border-[#e2e3e5] bg-white p-8 shadow-sm"><span className="eyebrow">Factory zero</span><h2>Create your Autera account</h2><p>Your first organization begins with an immutable factory configuration.</p><AuthForm mode="signup" /></div></main>; }
