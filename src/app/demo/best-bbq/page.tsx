import type { Metadata } from "next";
import DemoClient from "./DemoClient";

export const metadata: Metadata = {
  title: "Best BBQ — 716 State St, Santa Barbara",
  description:
    "Santa Maria-style tri-tip, ribs, hot links, bowls and family deals at Best BBQ, 716 State St, Santa Barbara. Open daily 10:30 AM – 8 PM. Call (805) 770-2444.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function Page() {
  return <DemoClient />;
}
