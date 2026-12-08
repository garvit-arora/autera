import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession())) redirect("/login");
  return children;
}
