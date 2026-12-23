import type { Metadata } from "next";
import DemoClient from "./DemoClient";

export const metadata: Metadata = {
  title: "Taqueria Mena — 409 State St, Santa Barbara",
  description:
    "Quesabirria, street tacos, burritos and catering at Taqueria Mena, 409 State St, Santa Barbara. Open daily 10 AM – 8 PM. Call (805) 962-9300 to order.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function Page() {
  return <DemoClient />;
}
