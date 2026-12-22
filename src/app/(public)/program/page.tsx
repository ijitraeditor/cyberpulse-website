import type { Metadata } from "next";
import { ComingSoon } from "@/components/site/ComingSoon";

export const metadata: Metadata = {
  title: "Program · CyberPulse 2027",
  description: "The CyberPulse 2027 program and session schedule, opening April 2027.",
};

export default function ProgramPage() {
  return <ComingSoon title="Program" opens="April 2027" intro="The full schedule of keynotes, paper sessions and industry talks." crumb="program" slot="program" />;
}
