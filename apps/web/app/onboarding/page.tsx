import { randomUUID } from "node:crypto";
import Link from "next/link";
import { OnboardingForm } from "@/components/onboarding-form";

export const metadata = { title: "Organization onboarding" };
const errors: Record<string, string> = {
  invalid_request: "Check the form fields and try again.",
  slug_exists: "That organization slug is taken. Choose a different one.",
  unavailable: "Organization creation is unavailable right now. Try again shortly.",
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="page studio-onboarding">
    <header className="page-head">
      <div><h1>Set up your organization</h1><p>Name your workspace, define its first objective, and set spending and worker limits.</p></div>
      <Link className="button secondary" href="/app/builder">Back to builder</Link>
    </header>
    <section className="card" aria-labelledby="organization-details">
      <div className="card-head"><h2 id="organization-details">Organization details</h2></div>
      <div className="card-body"><OnboardingForm requestId={randomUUID()} initialError={error && Object.hasOwn(errors, error) ? errors[error] : undefined} /></div>
    </section>
  </main>;
}
