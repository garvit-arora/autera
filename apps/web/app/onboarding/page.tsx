import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "@/components/onboarding-form";
import { readSession } from "@/lib/session";

export const metadata = { title: "Organization onboarding" };
export default async function OnboardingPage() { if (!(await readSession())) redirect("/login"); return <main className="onboarding"><Logo /><section className="onboarding-card"><span className="eyebrow">Organization onboarding</span><h1>Define the factory boundary.</h1><p>These inputs create a real organization, owner membership, policy, budget account, director and immutable factory version. Repository scripts are never executed during onboarding.</p><OnboardingForm /></section></main>; }
