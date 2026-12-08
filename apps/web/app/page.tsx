import type { Metadata } from "next";
import { AuteraLanding } from "@/components/autera-landing";

export const metadata: Metadata = {
  title: "Autera — The software factory that evolves itself",
  description: "Autonomous engineering infrastructure that coordinates AI engineers, verifies every change and improves the factory responsible for delivery."
};

export default function LandingPage() {
  return <AuteraLanding />;
}
