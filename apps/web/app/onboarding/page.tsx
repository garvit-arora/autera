import { randomUUID } from "node:crypto";
import { OnboardingForm } from "@/components/onboarding-form";

export const metadata = { title: "Organization onboarding" };
const errors: Record<string, string> = {
  invalid_request: "Check the form fields and try again.",
  slug_exists: "That organization slug is taken. Choose a different one.",
  unavailable: "Organization creation is unavailable right now. Try again shortly.",
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <OnboardingForm requestId={randomUUID()} initialError={error && Object.hasOwn(errors, error) ? errors[error] : undefined} />;
}
