import type { Metadata } from "next";
import DemoClient from "./DemoClient";

export const metadata: Metadata = {
  title: "SB Nail Bar — 632 State St, Santa Barbara",
  description:
    "Manicures, pedicures, gel, acrylic and nail art at SB Nail Bar, 632 State St, Santa Barbara. Book online or call (805) 560-0020.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function Page() {
  return <DemoClient />;
}
