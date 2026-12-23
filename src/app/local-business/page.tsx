import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "AI & Websites for Local Businesses",
  description:
    "Prime Mind Intelligence helps local businesses in California get more customers with websites, AI chat and booking agents, Google review management, missed-call text-back, and online ordering. Start with a free audit.",
  keywords: [
    "local business website",
    "AI agent for small business",
    "AI receptionist",
    "Google reviews management",
    "Santa Barbara web design",
    "California small business AI",
    "Prime Mind Intelligence",
  ],
  alternates: { canonical: "/local-business" },
  openGraph: {
    title: "AI & Websites for Local Businesses — Prime Mind Intelligence",
    description:
      "Websites, AI sales and booking agents, reviews, and automation for restaurants, salons, retail, and repair shops. Free audit, 14-day pilot.",
    url: "https://primemindintelligence.com/local-business",
    type: "website",
  },
};

const SERVICES = [
  {
    title: "Website design & build",
    body: "A fast, mobile-first website with your services, prices, photos, hours, and directions — built so customers can call, book, or order in one tap. No website yet, or an old one that does not work on phones? We fix that first.",
  },
  {
    title: "AI chat & sales agent",
    body: "An AI assistant on your website (and messaging channels) that answers questions about prices, hours, and availability 24/7, recommends products or services, and hands hot leads to you instead of letting them leave.",
  },
  {
    title: "AI receptionist & booking",
    body: "Missed calls are lost customers. We set up booking, reminders, and follow-ups so appointments get made and kept — even when you are busy with a customer or closed for the night.",
  },
  {
    title: "Google reviews & listing",
    body: "We clean up your Google Business Profile — correct hours, photos, services — reply to reviews in your voice, and ask happy customers for reviews at the right moment. Your rating is your storefront.",
  },
  {
    title: "Missed-call text-back",
    body: "When a call goes unanswered, the customer instantly gets a friendly text with a booking or ordering link. Simple, automatic, and it recovers sales you never knew you lost.",
  },
  {
    title: "Online ordering & payments",
    body: "Direct ordering and payments on your own site, so repeat customers order from you — not through a marketplace taking 15–30% of every sale.",
  },
  {
    title: "AI search visibility",
    body: "Customers now ask ChatGPT, Muse, and Google AI for the best salon, restaurant, or repair shop nearby. We structure your business information so AI assistants can find, understand, and recommend you.",
  },
  {
    title: "Short video & content",
    body: "Short, scroll-stopping videos of your food, work, products, and before-and-afters — filmed and edited into a monthly pack you can post without spending your evenings on it.",
  },
  {
    title: "Automation & follow-up",
    body: "Quote requests, appointment reminders, review requests, birthday and win-back offers, and a simple customer list you actually own. The follow-up happens automatically; you just serve customers.",
  },
  {
    title: "Maintenance & support",
    body: "Hosting, updates, backups, security, and small changes handled for you every month — one call or email, no ticket queues, no surprise invoices.",
  },
];

const WHO = [
  "Restaurants, cafes & bakeries",
  "Salons, barbers, nails & spas",
  "Retail, boutiques & gift shops",
  "Phone, bike, jewelry & auto repair",
  "Clinics & wellness practices",
  "Hotels & local hospitality",
];

const STEPS = [
  {
    title: "1. Free audit",
    body: "We check your website, Google listing, reviews, and how customers reach you today. You get a short, honest list of what is costing you customers — free, no obligation.",
  },
  {
    title: "2. 14-day pilot",
    body: "We set up one thing first — for example missed-call text-back, review replies, or an AI booking assistant — and run it for 14 days so you can see real results before committing.",
  },
  {
    title: "3. Setup & launch",
    body: "If the pilot works, we build the full setup: website, AI agent, booking or ordering, and follow-up automation — tested with you, in plain language, no jargon.",
  },
  {
    title: "4. Monthly support",
    body: "One simple monthly plan covers hosting, updates, review replies, and improvements. You see a short report of calls, bookings, and reviews every month.",
  },
];

const WORK = [
  {
    title: "FixUp reporting system — Santa Barbara",
    body: "A multi-store daily reporting and operations system built for a Santa Barbara phone-repair business: daily sales reports, staff workflows, and secure logins for store teams.",
  },
  {
    title: "C5K / IJAISM publishing platform",
    body: "A complete academic publishing platform running 12 journals — submissions, peer review, payments, and PDF generation, designed, built, and operated end to end.",
  },
  {
    title: "RAGSec — AI security",
    body: "AI security research and tooling that tests whether AI assistants can be tricked by malicious documents — so the AI agents we deploy for businesses are checked, not just switched on.",
  },
  {
    title: "NextOfKin",
    body: "A live product that helps families keep emergency and medical information ready for a parent — proof we build, launch, and maintain real software people rely on.",
  },
];

export default function Page() {
  return (
    <div className="bg-[#070B1F] min-h-screen">
      {/* Hero */}
      <section className="pt-36 pb-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-[11px] font-black tracking-[0.22em] uppercase text-cyan-400 mb-5">
            Prime Mind Intelligence · For Local Businesses
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.05] text-white mb-6">
            Your shop, answering and
            <span className="block bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
              selling 24/7
            </span>
          </h1>
          <p className="text-lg text-white/55 leading-relaxed max-w-3xl mx-auto mb-4">
            Prime Mind Intelligence is a California AI &amp; IT company. For local
            businesses we build the practical things that bring customers:
            a website that works, an AI agent that answers and books, Google
            reviews handled, and follow-up that happens automatically.
          </p>
          <p className="text-base text-white/45 leading-relaxed max-w-3xl mx-auto mb-10">
            Most local shops have a website but no AI helping sales — missed
            calls, unanswered reviews, and customers who never come back.
            That gap is exactly what we close.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-[0_0_28px_rgba(37,99,235,0.45)] transition-colors duration-200"
            >
              Get a free audit
            </Link>
            <a
              href="mailto:hello@primemindintelligence.com"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border border-white/10 bg-white/[0.04] hover:border-blue-500/40 text-white/80 hover:text-white font-semibold transition-all duration-200"
            >
              hello@primemindintelligence.com
            </a>
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap justify-center gap-2.5">
            {WHO.map((item) => (
              <span
                key={item}
                className="px-4 py-2 rounded-full border border-white/[0.09] bg-white/[0.04] text-sm text-white/65"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="px-4 sm:px-6 py-16 border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-black text-white text-center mb-4">
            What we can do for your business
          </h2>
          <p className="text-white/50 text-center max-w-2xl mx-auto mb-12">
            Pick one service or the full system. Everything is set up for you
            and explained in plain language — you run your shop, we run the
            technology.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES.map((service) => (
              <article
                key={service.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 hover:border-blue-500/30 hover:bg-white/[0.05] transition-all duration-200"
              >
                <h3 className="text-base font-bold text-white mb-2.5">
                  {service.title}
                </h3>
                <p className="text-sm text-white/50 leading-relaxed">
                  {service.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 sm:px-6 py-16 border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-black text-white text-center mb-12">
            How it works
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((step) => (
              <article
                key={step.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6"
              >
                <h3 className="text-base font-bold text-cyan-300 mb-2.5">
                  {step.title}
                </h3>
                <p className="text-sm text-white/50 leading-relaxed">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
          <p className="text-center text-white/45 text-sm mt-10 max-w-2xl mx-auto">
            Pricing is a custom quote after the free audit — it depends on
            what your business actually needs. No long contracts to start:
            the 14-day pilot comes first, and you keep it only if it earns
            its place.
          </p>
        </div>
      </section>

      {/* Proof of work */}
      <section className="px-4 sm:px-6 py-16 border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-black text-white text-center mb-4">
            Real software, already built and running
          </h2>
          <p className="text-white/50 text-center max-w-2xl mx-auto mb-12">
            Prime Mind Intelligence designs, builds, and operates its own
            products — the same team and tools we bring to your business.
          </p>
          <div className="grid sm:grid-cols-2 gap-5">
            {WORK.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6"
              >
                <h3 className="text-base font-bold text-white mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-white/50 leading-relaxed">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact / verify */}
      <section className="px-4 sm:px-6 py-16 border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto text-center rounded-3xl border border-blue-500/20 bg-gradient-to-b from-blue-600/[0.08] to-transparent p-8 sm:p-12">
          <h2 className="text-3xl font-black text-white mb-4">
            Verify us, then talk to us
          </h2>
          <p className="text-white/55 leading-relaxed mb-3">
            Prime Mind Intelligence LLC · California, USA · Remote-first,
            working with local businesses in person where it matters.
          </p>
          <p className="text-white/55 leading-relaxed mb-8">
            Email{" "}
            <a
              href="mailto:hello@primemindintelligence.com"
              className="text-blue-300 hover:text-blue-200 font-semibold"
            >
              hello@primemindintelligence.com
            </a>{" "}
            or use the contact form. We reply within 24 hours on business
            days — with a short audit of your online presence, not a sales
            script.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-[0_0_28px_rgba(37,99,235,0.45)] transition-colors duration-200"
          >
            Start with a free audit
          </Link>
        </div>
      </section>
    </div>
  );
}
