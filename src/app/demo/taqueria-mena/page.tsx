import type { Metadata } from "next";
import DemoClient from "./DemoClient";

export const metadata: Metadata = {
  title: "Taqueria Mena — Concept Demo by Prime Mind Intelligence",
  description:
    "Free concept demo website and AI assistant for Taqueria Mena, 409 State St, Santa Barbara. Built by Prime Mind Intelligence. Not the official website yet.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function Page() {
  return <DemoClient />;
}
