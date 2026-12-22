import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const heading = Space_Grotesk({
  variable: "--font-heading-face",
  subsets: ["latin"],
  display: "swap",
});

const body = Noto_Sans({
  variable: "--font-body-face",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CyberPulse 2027",
  description:
    "CyberPulse 2027, the International Conference on Cybersecurity, AI, Cloud, and Cyber-Physical Systems.",
  // Staging only. Read at build time for prerendered pages, like robots.ts.
  ...(process.env.SITE_NOINDEX === "true" && { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${heading.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
