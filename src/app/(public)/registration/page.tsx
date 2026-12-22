import type { Metadata } from "next";
import { ComingSoon } from "@/components/site/ComingSoon";

export const metadata: Metadata = {
  title: "Registration · CyberPulse 2027",
  description: "Registration for CyberPulse 2027 opens in April 2027.",
};

export default function RegistrationPage() {
  return <ComingSoon title="Registration" opens="April 2027" intro="Register to attend in person in Pennsylvania or remotely." crumb="registration" slot="registration" />;
}
