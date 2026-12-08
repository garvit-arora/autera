import Link from "next/link";
import { OnboardingForm } from "@/components/onboarding-form";

export const metadata = { title: "Organization onboarding" };
export default function OnboardingPage() {
  return <main className="page studio-onboarding">
    <header className="page-head">
      <div><h1>Set up your organization</h1><p>Name your workspace, define its first objective, and set spending and worker limits.</p></div>
      <Link className="button secondary" href="/app/builder">Back to builder</Link>
    </header>
    <section className="card" aria-labelledby="organization-details">
      <div className="card-head"><h2 id="organization-details">Organization details</h2></div>
      <div className="card-body"><OnboardingForm /></div>
    </section>
  </main>;
}
