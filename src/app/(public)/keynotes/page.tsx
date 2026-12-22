import type { Metadata } from "next";
import { ComingSoon } from "@/components/site/ComingSoon";

export const metadata: Metadata = {
  title: "Keynotes · CyberPulse 2027",
  description: "Keynote speakers for CyberPulse 2027 will be announced in April 2027.",
};

export default function KeynotesPage() {
  return <ComingSoon title="Keynotes" opens="April 2027" intro="Leaders in security, AI, cloud and cyber-physical systems." crumb="keynotes" slot="keynotes" />;
}
