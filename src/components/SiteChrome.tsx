"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar/Navbar";
import { Footer } from "@/components/footer/Footer";

// Client demo pages (e.g. /demo/taqueria-mena) stand on their own:
// no Prime Mind header/footer chrome, only a small footer credit on the page.
export function SiteHeader() {
  const pathname = usePathname();
  if (pathname?.startsWith("/demo/")) return null;
  return <Navbar />;
}

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith("/demo/")) return null;
  return <Footer />;
}
