"use client";

import { useEffect, useRef, useState } from "react";

const PHONE = "(805) 560-0020";
const TEL = "tel:+18055600020";
const SMS_NUM = "+18055600020";
const BOOKING_KEY = "sb-nail-bar-last-booking-v1";

type Service = { id: string; name: string; desc: string; price: number; mins: number; tag?: string; keywords: string[] };

const SERVICES: Service[] = [
  { id: "basic-mani", name: "Basic Manicure", desc: "Shaping, cuticle care, massage & polish.", price: 25, mins: 25, keywords: ["basic manicure", "manicure", "mani"] },
  { id: "basic-pedi", name: "Basic Pedicure", desc: "Soak, shaping, cuticle care, massage & polish.", price: 34, mins: 30, tag: "Most booked", keywords: ["basic pedicure", "pedicure", "pedi"] },
  { id: "gel-mani", name: "Gel Manicure", desc: "Long-lasting gel polish, glossy for weeks.", price: 67, mins: 45, tag: "Lasts weeks", keywords: ["gel manicure", "gel mani", "gel nails", "gel"] },
  { id: "french-mani", name: "French Manicure", desc: "Clean, classic French tips.", price: 49, mins: 45, keywords: ["french"] },
  { id: "acrylic-fill", name: "Acrylic Fill-In", desc: "Refresh your set, rebalance & polish.", price: 50, mins: 40, keywords: ["acrylic fill", "fill-in", "fill in", "acrylic"] },
  { id: "organic-mani", name: "Organic / Herbal Manicure", desc: "Herb-infused soak and gentle, natural care.", price: 61, mins: 50, keywords: ["organic", "herbal"] },
  { id: "paraffin-mani", name: "Paraffin Wax Manicure", desc: "Warm paraffin for soft hands and deep moisture.", price: 59, mins: 50, keywords: ["paraffin"] },
  { id: "nail-repair", name: "Nail Repair (per nail)", desc: "Fix a broken or lifted nail, fast.", price: 5, mins: 15, keywords: ["repair", "broken nail", "fix"] },
];

const REVIEWS = [
  { name: "Jeamy", text: "I got a pedicure and manicure! Moon and Bobby were amazing. Will definitely be coming back…", source: "Google review" },
  { name: "Google reviewer", text: "Emily was my nail tech, and she did an incredible job. I'll definitely be coming back.", source: "Google review" },
  { name: "Google reviewer", text: "Love this place, I've been coming for years! I always do Gel-X and they last me a month with no lifting.", source: "Google review" },
  { name: "Google reviewer", text: "Had a wonderful experience, got my nails done pink French with Forest. I highly recommend this place.", source: "Google review" },
  { name: "Google reviewer", text: "Fast and friendly service. My daughters and I were very happy with our nails and pedicures. Thanks!", source: "Google review" },
];

// ---- Scheduling: any date today → +60 days, slots from salon hours ----
const MAX_DAYS_AHEAD = 60;

function toISODate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function parseISODate(iso: string) {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day);
}
function prettyDate(iso: string) {
  return parseISODate(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
function salonHours(iso: string) {
  // Mon–Sat 9 AM–8 PM · Sun 10 AM–7 PM
  return parseISODate(iso).getDay() === 0 ? { open: 10, close: 19 } : { open: 9, close: 20 };
}
function formatSlot(mins: number) {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}
// All bookable start times for a date: every 30 min, last start leaves room
// for the service before close; past times today are removed.
function slotsFor(iso: string, serviceMins = 30): string[] {
  const { open, close } = salonHours(iso);
  const now = new Date();
  const isToday = iso === toISODate(now);
  const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : 0;
  const out: string[] = [];
  for (let t = open * 60; t + serviceMins <= close * 60; t += 30) {
    if (t >= earliest) out.push(formatSlot(t));
  }
  return out;
}
// Suggested (popular) times first, then the rest.
const POPULAR = ["10:30 AM", "11:30 AM", "2:30 PM", "3:30 PM", "4:30 PM", "5:30 PM"];
function suggestedSlots(iso: string, serviceMins = 30): string[] {
  const all = slotsFor(iso, serviceMins);
  const pop = POPULAR.filter((t) => all.includes(t));
  return pop.length ? pop : all.slice(0, 6);
}
function nextDays(n: number) {
  const out: { label: string; value: string; iso: string }[] = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const day = addDays(d, i);
    const iso = toISODate(day);
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : day.toLocaleDateString("en-US", { weekday: "short" });
    const value = prettyDate(iso);
    out.push({ label: `${label} · ${value}`, value, iso });
  }
  return out;
}

type Msg = { from: "bot" | "user"; text: string };
type Booking = { number: string; service: string; price: number; date: string; dateISO?: string; time: string; name: string; phone: string; email?: string; notes: string; emailSent?: boolean; customerEmailSent?: boolean };
type Step = "idle" | "service" | "date" | "time" | "name" | "phone" | "email" | "done";

export default function DemoClient() {
  const [owner, setOwner] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "Hi! I'm Bella, SB Nail Bar's AI receptionist 💅 Ask about services, prices or hours — or tap Book and I'll set your appointment in under a minute." },
  ]);
  const chatRef = useRef<HTMLDivElement>(null);

  // Booking form state
  const [serviceId, setServiceId] = useState("basic-pedi");
  const [dateISO, setDateISO] = useState(toISODate(addDays(new Date(), 1)));
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [showAllTimes, setShowAllTimes] = useState(false);
  const [time, setTime] = useState("2:30 PM");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [booking, setBooking] = useState<Booking | null>(null);
  const [showBooking, setShowBooking] = useState(false);

  // Chat booking state machine
  const [step, setStep] = useState<Step>("idle");
  const [draft, setDraft] = useState<Partial<Booking>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BOOKING_KEY);
      if (saved) setBooking(JSON.parse(saved) as Booking);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, chatOpen]);

  const service = SERVICES.find((s) => s.id === serviceId) || SERVICES[0];
  const days = nextDays(7);
  const todayISO = toISODate(new Date());
  const maxISO = toISODate(addDays(new Date(), MAX_DAYS_AHEAD));
  const formSlots = slotsFor(dateISO, service.mins);
  const formSuggested = suggestedSlots(dateISO, service.mins);

  function pickDate(iso: string, svcMins = service.mins) {
    setDateISO(iso);
    setShowAllTimes(false);
    const sugg = suggestedSlots(iso, svcMins);
    if (sugg.length && !slotsFor(iso, svcMins).includes(time)) setTime(sugg[0]);
    else if (sugg.length && !sugg.includes(time)) setTime(sugg[0]);
  }

  async function confirmBooking(b: Booking): Promise<Booking> {
    // Notify the salon by email; UI shows the true result.
    let final = b;
    try {
      const res = await fetch("/api/demo/sb-nail-bar/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(b),
      });
      const data = await res.json().catch(() => null);
      final = { ...b, emailSent: Boolean(data?.emailSent), customerEmailSent: Boolean(data?.customerEmailSent) };
    } catch {
      final = { ...b, emailSent: false, customerEmailSent: false };
    }
    setBooking(final);
    try { localStorage.setItem(BOOKING_KEY, JSON.stringify(final)); } catch { /* ignore */ }
    return final;
  }

  async function submitForm() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Please enter your name.";
    if (phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a valid phone number.";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "That email looks incomplete.";
    if (!formSlots.includes(time)) e.time = "Please pick an available time.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSending(true);
    await confirmBooking({
      number: "SB-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      service: service.name, price: service.price, date: prettyDate(dateISO), dateISO, time,
      name: name.trim(), phone: phone.trim(), email: email.trim() || undefined, notes: notes.trim(),
    });
    setSending(false);
    setShowBooking(false);
    setTimeout(() => document.getElementById("confirmation")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function openBooking(id?: string) {
    if (id) setServiceId(id);
    setShowBooking(true);
    setTimeout(() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function bot(text: string) { setMsgs((m) => [...m, { from: "bot", text }]); }

  function startChatBooking(svc?: Service) {
    if (svc) {
      setDraft({ service: svc.name, price: svc.price });
      setStep("date");
      bot(`Great choice — ${svc.name}, $${svc.price}, about ${svc.mins} min. Which day? Tap a suggestion, pick any date in the next 2 months below, or type e.g. "tomorrow".`);
    } else {
      setStep("service");
      bot("I'd love to book you! Which service? " + SERVICES.slice(0, 5).map((s) => `${s.name} ($${s.price})`).join(" · ") + " — tap a service below or type its name.");
    }
  }

  function handleChat(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setMsgs((m) => [...m, { from: "user", text }]);
    const q = text.toLowerCase();

    // Booking state machine
    if (step === "service") {
      const svc = SERVICES.find((s) => s.keywords.some((k) => q.includes(k)));
      if (svc) { startChatBooking(svc); return; }
      bot("I didn't catch that service. Try: manicure, pedicure, gel, French, or acrylic fill-in."); return;
    }
    if (step === "date") {
      const svcMins = SERVICES.find((s) => s.name === draft.service)?.mins || 30;
      let iso: string | null = null;
      const isoMatch = text.match(/\d{4}-\d{2}-\d{2}/);
      if (isoMatch && isoMatch[0] >= todayISO && isoMatch[0] <= maxISO) iso = isoMatch[0];
      else {
        const match = days.find((d) => q.includes(d.value.toLowerCase()) || (q.includes("today") && d.label.startsWith("Today")) || (q.includes("tomorrow") && d.label.startsWith("Tomorrow")));
        const inDays = q.match(/in (\d+) days?/);
        if (match) iso = match.iso;
        else if (inDays) { const n = Math.min(MAX_DAYS_AHEAD, parseInt(inDays[1], 10)); iso = toISODate(addDays(new Date(), n)); }
        else if (q.includes("next week")) iso = toISODate(addDays(new Date(), 7));
        else if (q.includes("next month")) iso = toISODate(addDays(new Date(), 30));
      }
      if (!iso) { bot("Tap a suggested day, use the date picker below (any date in the next 2 months), or type \"tomorrow\" / \"in 10 days\"."); return; }
      const sugg = suggestedSlots(iso, svcMins);
      if (!sugg.length) { bot(`Sorry, no times left on ${prettyDate(iso)} — please pick another date.`); return; }
      setDraft((d) => ({ ...d, date: prettyDate(iso), dateISO: iso }));
      setStep("time");
      bot(`${prettyDate(iso)} it is. Popular times: ${sugg.join(", ")}. Tap one, or type any time we're open (${salonHours(iso).open === 10 ? "10 AM–7 PM Sundays" : "9 AM–8 PM"}).`); return;
    }
    if (step === "time") {
      const svcMins = SERVICES.find((s) => s.name === draft.service)?.mins || 30;
      const all = slotsFor(draft.dateISO || todayISO, svcMins);
      const match = all.find((t) => q.replace(/\s/g, "").includes(t.toLowerCase().replace(/\s/g, ""))) ||
        all.find((t) => q.includes(t.split(":")[0]) && q.includes(t.slice(-2).toLowerCase()));
      if (!match) { bot(`That time isn't available. Open times: ${suggestedSlots(draft.dateISO || todayISO, svcMins).join(", ")} — tap one below.`); return; }
      setDraft((d) => ({ ...d, time: match }));
      setStep("name");
      bot(`${match} — almost done. What's your name?`); return;
    }
    if (step === "name") {
      setDraft((d) => ({ ...d, name: text }));
      setStep("phone");
      bot(`Thanks, ${text.split(" ")[0]}! Best phone number for your confirmation text?`); return;
    }
    if (step === "phone") {
      if (text.replace(/\D/g, "").length < 7) { bot("That number looks short — please type your full phone number."); return; }
      setDraft((d) => ({ ...d, phone: text }));
      setStep("email");
      bot("Want an email confirmation too? Type your email, or tap Skip."); return;
    }
    if (step === "email") {
      const skip = q === "skip" || q === "no" || q === "no thanks";
      if (!skip && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) { bot("That email looks incomplete — type it again, or tap Skip."); return; }
      const b: Booking = {
        number: "SB-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
        service: draft.service || service.name, price: draft.price || service.price,
        date: draft.date || days[1].value, dateISO: draft.dateISO, time: draft.time || "2:30 PM",
        name: draft.name || "Guest", phone: draft.phone || "", email: skip ? undefined : text, notes: "",
      };
      setStep("done");
      bot(`Booking you now, ${b.name.split(" ")[0]}…`);
      void confirmBooking(b).then((final) => {
        bot(`You're booked! 🎉 ${final.service} on ${final.date} at ${final.time}. Confirmation ${final.number}. ${final.emailSent ? "We've emailed the salon your appointment" + (final.customerEmailSent ? " and sent your email confirmation." : ".") : "Tap \"Text salon\" below to send it to us, or just show this screen when you arrive."} Pay at the salon — no card needed now.`);
      });
      return;
    }

    // FAQ
    const svc = SERVICES.find((s) => s.keywords.some((k) => q.includes(k)));
    if (q.includes("book") || q.includes("appointment") || q.includes("reserv")) { startChatBooking(svc); return; }
    if (svc && (q.includes("price") || q.includes("cost") || q.includes("how much") || q.includes("$"))) {
      bot(`${svc.name} is $${svc.price} (about ${svc.mins} min). Want me to book it? Tap Book below.`); return;
    }
    if (q.includes("price") || q.includes("cost") || q.includes("menu") || q.includes("service")) {
      bot("Our menu: " + SERVICES.map((s) => `${s.name} $${s.price}`).join(" · ") + ". Prices from our online listing — salon confirms at visit. Want to book one?"); return;
    }
    if (q.includes("hour") || q.includes("open") || q.includes("close") || q.includes("when")) {
      bot("We're open Mon–Sat 9 AM–8 PM and Sun 10 AM–7 PM. Walk-ins welcome, appointments get priority."); return;
    }
    if (q.includes("where") || q.includes("address") || q.includes("park") || q.includes("location")) {
      bot("We're at 632 State St, Santa Barbara, CA 93101 — downtown, near the Funk Zone. Tap Directions on the page for the map."); return;
    }
    if (q.includes("walk")) { bot("Yes, walk-ins are welcome! Booking ahead means no wait, especially Fri–Sun."); return; }
    if (q.includes("gel-x") || q.includes("gel x") || q.includes("extension") || q.includes("dip") || q.includes("art") || q.includes("wax") || q.includes("lash")) {
      bot("Yes — we also offer Gel-X extensions, dip powder, custom nail art, waxing and lash services. Call us at " + PHONE + " for exact pricing, or book a manicure/pedicure here and ask in notes."); return;
    }
    if (q.includes("group") || q.includes("party") || q.includes("bachelorette") || q.includes("birthday")) {
      bot("Groups are our specialty — birthdays and bachelorette parties love the bar seating. Call " + PHONE + " to reserve your group, or book one seat here and note your party size."); return;
    }
    if (q.includes("cancel") || q.includes("reschedul")) {
      bot("No problem — call or text us at " + PHONE + " and we'll move your appointment. Please give us a few hours' notice when you can."); return;
    }
    if (q.includes("hi") || q.includes("hello") || q.includes("hey")) {
      bot("Hello! 💅 Want prices, hours, or shall I book your nails?"); return;
    }
    bot("I can help with services, prices, hours and booking. Try “book a pedicure” or tap Book below. For anything else, call us at " + PHONE + ".");
  }

  const smsBody = booking
    ? encodeURIComponent(`Hi SB Nail Bar! Booking ${booking.number}: ${booking.service} ($${booking.price}) on ${booking.date} at ${booking.time}. Name: ${booking.name}, Phone: ${booking.phone}${booking.notes ? `. Notes: ${booking.notes}` : ""}`)
    : "";

  return (
    <main className="min-h-screen bg-[#fff8f5] text-[#3d2c2e] pb-28">
      {/* Hero */}
      <header className="bg-gradient-to-br from-[#f7d9d4] via-[#f3c6c0] to-[#e8a7a0] px-5 pt-12 pb-10 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-[#8a4b44]">632 State Street · Santa Barbara</p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-serif font-bold text-[#5b2a26]">SB Nail Bar</h1>
        <p className="mt-3 text-base sm:text-lg text-[#6d3a34]">Manicures · Pedicures · Gel · Acrylic · Nail Art</p>
        <p className="mt-2 text-sm font-medium">★★★★☆ 4.3 from 582 Google reviews</p>
        <p className="mt-1 text-sm text-[#6d3a34]">Mon–Sat 9 AM–8 PM · Sun 10 AM–7 PM · Walk-ins welcome</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => openBooking()} className="rounded-full bg-[#5b2a26] text-white px-7 py-3 font-semibold shadow-lg">Book appointment</button>
          <a href={TEL} className="rounded-full bg-white/80 px-7 py-3 font-semibold shadow">📞 {PHONE}</a>
          <a href="https://www.instagram.com/sbnailbar805" target="_blank" rel="noreferrer" className="rounded-full bg-white/80 px-7 py-3 font-semibold shadow">Instagram @sbnailbar805</a>
        </div>
      </header>

      {/* Services */}
      <section className="max-w-3xl mx-auto px-5 py-10">
        <h2 className="text-2xl font-serif font-bold text-center">Services & prices</h2>
        <p className="text-center text-sm text-[#8a6a66] mt-1">Prices from our online listing — salon confirms at your visit.</p>
        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          {SERVICES.map((s) => (
            <article key={s.id} className="rounded-2xl bg-white p-5 shadow-sm border border-[#f3ddd8]">
              <div className="flex justify-between items-start gap-2">
                <h3 className="font-semibold">{s.name}</h3>
                <span className="font-bold text-[#b0524a] whitespace-nowrap">${s.price}</span>
              </div>
              <p className="text-sm text-[#7a5a56] mt-1">{s.desc}</p>
              <p className="text-xs text-[#a07a74] mt-1">About {s.mins} min{s.tag ? ` · ${s.tag}` : ""}</p>
              <button onClick={() => openBooking(s.id)} className="mt-3 w-full rounded-full bg-[#f7d9d4] hover:bg-[#f3c6c0] py-2 font-semibold text-[#5b2a26]">Book {s.name}</button>
            </article>
          ))}
        </div>
        <p className="text-center text-sm mt-5 text-[#7a5a56]">Also: Gel-X extensions · dip powder · custom nail art · waxing · lashes — call {PHONE} for pricing.</p>
      </section>

      {/* Reviews */}
      <section className="bg-white border-y border-[#f3ddd8] px-5 py-10">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-serif font-bold text-center">Clients love us</h2>
          <p className="text-center text-sm text-[#8a6a66] mt-1">4.3 ★ · 582 Google reviews</p>
          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            {REVIEWS.map((r, i) => (
              <blockquote key={i} className="rounded-2xl bg-[#fff8f5] p-5 border border-[#f3ddd8]">
                <p className="text-[#e8a13a]">★★★★★</p>
                <p className="mt-2 text-sm leading-relaxed">“{r.text}”</p>
                <footer className="mt-3 text-xs text-[#8a6a66]">{r.name} · {r.source}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Booking */}
      <section id="book" className="max-w-xl mx-auto px-5 py-10">
        <h2 className="text-2xl font-serif font-bold text-center">Book in under a minute</h2>
        <p className="text-center text-sm text-[#8a6a66] mt-1">No card needed. Pay at the salon.</p>
        {!showBooking && !booking && (
          <button onClick={() => openBooking()} className="mt-6 w-full rounded-full bg-[#5b2a26] text-white py-4 font-semibold text-lg shadow-lg">Start booking</button>
        )}
        {showBooking && (
          <div className="mt-6 rounded-3xl bg-white p-6 shadow border border-[#f3ddd8] space-y-4">
            <label className="block text-sm font-semibold">Service
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-3 bg-white">
                {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name} — ${s.price} · {s.mins} min</option>)}
              </select>
            </label>
            <div>
              <p className="text-sm font-semibold mb-2">Day — suggestions</p>
              <div className="flex flex-wrap gap-2">
                {days.slice(0, 4).map((d) => (
                  <button key={d.iso} onClick={() => pickDate(d.iso)} className={`rounded-full px-4 py-2 text-sm font-medium ${dateISO === d.iso ? "bg-[#5b2a26] text-white" : "bg-[#f7d9d4]"}`}>{d.label}</button>
                ))}
              </div>
              <p className="text-sm font-semibold mt-4 mb-2">…or pick any date (next 2 months)</p>
              <div className="rounded-2xl border border-[#e8ccc6] p-3">
                <div className="flex items-center justify-between mb-2">
                  <button aria-label="Previous month" disabled={calMonth <= new Date(new Date().getFullYear(), new Date().getMonth(), 1)}
                    onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                    className="rounded-full bg-[#f7d9d4] w-9 h-9 font-bold disabled:opacity-30">‹</button>
                  <p className="font-semibold text-sm">{calMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
                  <button aria-label="Next month" disabled={toISODate(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1)) > maxISO}
                    onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                    className="rounded-full bg-[#f7d9d4] w-9 h-9 font-bold disabled:opacity-30">›</button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs text-[#a07a74] mb-1">
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <span key={d}>{d}</span>)}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: new Date(calMonth.getFullYear(), calMonth.getMonth(), 1).getDay() }).map((_, i) => <span key={"x" + i} />)}
                  {Array.from({ length: new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate() }, (_, i) => {
                    const iso = toISODate(new Date(calMonth.getFullYear(), calMonth.getMonth(), i + 1));
                    const disabled = iso < todayISO || iso > maxISO || slotsFor(iso, service.mins).length === 0;
                    return (
                      <button key={iso} disabled={disabled} onClick={() => pickDate(iso)}
                        className={`rounded-full py-2 text-sm font-medium ${dateISO === iso ? "bg-[#5b2a26] text-white" : disabled ? "text-[#d8c4c0]" : "bg-[#fff1ee] hover:bg-[#f7d9d4]"}`}>
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
                <label className="block text-xs font-semibold mt-3">Jump to date
                  <input type="date" value={dateISO} min={todayISO} max={maxISO}
                    onChange={(e) => { if (e.target.value) { pickDate(e.target.value); const d = parseISODate(e.target.value); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1)); } }}
                    className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-2" />
                </label>
              </div>
              <p className="text-sm mt-2">Selected: <strong>{prettyDate(dateISO)}</strong> · open {salonHours(dateISO).open === 10 ? "10 AM–7 PM" : "9 AM–8 PM"}</p>
            </div>
            <div>
              <p className="text-sm font-semibold mb-2">Time — popular times</p>
              {formSlots.length === 0 ? (
                <p className="text-sm text-red-600">No times left this day — please pick another date.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(showAllTimes ? formSlots : formSuggested).map((t) => (
                      <button key={t} onClick={() => setTime(t)} className={`rounded-full px-4 py-2 text-sm font-medium ${time === t ? "bg-[#5b2a26] text-white" : "bg-[#f7d9d4]"}`}>{t}</button>
                    ))}
                  </div>
                  <button onClick={() => setShowAllTimes(!showAllTimes)} className="mt-2 text-sm underline text-[#8a4b44]">
                    {showAllTimes ? "Show popular times only" : `See all ${formSlots.length} times`}
                  </button>
                  {errors.time && <p className="text-red-600 text-xs mt-1">{errors.time}</p>}
                </>
              )}
            </div>
            <label className="block text-sm font-semibold">Your name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sofia Martinez" className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-3" />
              {errors.name && <span className="text-red-600 text-xs">{errors.name}</span>}
            </label>
            <label className="block text-sm font-semibold">Phone for confirmation text
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="(805) 555-0123" className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-3" />
              {errors.phone && <span className="text-red-600 text-xs">{errors.phone}</span>}
            </label>
            <label className="block text-sm font-semibold">Email for confirmation (optional)
              <input value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" placeholder="you@example.com" className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-3" />
              {errors.email && <span className="text-red-600 text-xs">{errors.email}</span>}
            </label>
            <label className="block text-sm font-semibold">Notes (optional)
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tech request, nail art idea, party size…" className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-3" />
            </label>
            <button onClick={submitForm} disabled={sending} className="w-full rounded-full bg-[#5b2a26] text-white py-4 font-semibold text-lg disabled:opacity-50">{sending ? "Booking…" : `Confirm booking · ${service.name} $${service.price}`}</button>
            <p className="text-xs text-center text-[#8a6a66]">We email the salon your appointment right away.</p>
            <button onClick={() => setShowBooking(false)} className="w-full text-sm text-[#8a6a66] underline">Back</button>
          </div>
        )}

        {booking && (
          <div id="confirmation" className="mt-6 rounded-3xl bg-[#5b2a26] text-white p-6 shadow-lg text-center">
            <p className="text-3xl">🎉</p>
            <h3 className="text-xl font-bold mt-2">You're booked, {booking.name.split(" ")[0]}!</h3>
            <p className="mt-2">{booking.service} · ${booking.price}</p>
            <p>{booking.date} at {booking.time}</p>
            <p className="mt-1 text-sm opacity-80">Confirmation {booking.number} · Pay at salon</p>
            <p className="mt-2 text-sm">{booking.emailSent ? `📧 Salon emailed your appointment${booking.customerEmailSent ? " · confirmation sent to your email" : ""}` : "📲 Tap below to text the salon your booking"}</p>
            <div className="mt-5 grid gap-3">
              <a href={`sms:${SMS_NUM}?&body=${smsBody}`} className="rounded-full bg-white text-[#5b2a26] py-3 font-semibold">📲 Text booking to salon</a>
              <a href={TEL} className="rounded-full bg-white/15 py-3 font-semibold">📞 Call {PHONE} to confirm</a>
              <button onClick={() => { setBooking(null); openBooking(); }} className="text-sm underline opacity-80">Book another appointment</button>
            </div>
          </div>
        )}
      </section>

      {/* Visit */}
      <section className="max-w-3xl mx-auto px-5 pb-10 text-center">
        <h2 className="text-2xl font-serif font-bold">Visit us</h2>
        <p className="mt-2">632 State St, Santa Barbara, CA 93101</p>
        <p className="text-sm text-[#7a5a56]">Mon–Sat 9 AM–8 PM · Sun 10 AM–7 PM</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href="https://www.google.com/maps/search/?api=1&query=SB+Nail+Bar+632+State+St+Santa+Barbara+CA+93101" target="_blank" rel="noreferrer" className="rounded-full bg-[#f7d9d4] px-6 py-3 font-semibold">Directions</a>
          <a href={TEL} className="rounded-full bg-[#f7d9d4] px-6 py-3 font-semibold">Call salon</a>
        </div>
      </section>

      {/* Owner view */}
      <section className="max-w-3xl mx-auto px-5 pb-6 text-center">
        <button onClick={() => setOwner(!owner)} className="text-xs text-[#a07a74] underline">Owner view</button>
        {owner && (
          <div className="mt-4 text-left rounded-3xl bg-white border border-[#f3ddd8] p-6 space-y-4 text-sm">
            <h3 className="font-bold">What this system does for SB Nail Bar</h3>
            <p><strong>Booking email (automatic):</strong> every website/AI booking emails the salon instantly — service, date, time, customer name & phone — and the customer gets a confirmation email too. Customers pick any date up to 2 months ahead, with popular times suggested first.</p>
            <p><strong>Missed-call text (automatic):</strong> “Hi, this is SB Nail Bar — sorry we missed your call! Book here in 1 minute: primemindintelligence.com/demo/sb-nail-bar or reply with your service + time. 💅”</p>
            <p><strong>Review replies (drafted for you):</strong> every Google review answered within a day, in your voice — happy clients thanked by name, unhappy ones invited back privately before they spread.</p>
            <p><strong>Rebooking reminder:</strong> 3 weeks after a gel set, client gets “Time for your fill? Your usual Saturday 2:30 is open — tap to book.”</p>
            <div className="rounded-2xl bg-[#fff8f5] p-4">
              <p className="font-semibold">Weekly report (sample)</p>
              <ul className="mt-2 space-y-1">
                <li>Bookings from website/AI: 23</li>
                <li>After-hours bookings captured: 9</li>
                <li>Missed calls texted back: 14 → 6 booked</li>
                <li>New Google reviews: 5 · all replied</li>
                <li>Estimated added revenue: $1,150</li>
              </ul>
            </div>
          </div>
        )}
      </section>

      <footer className="text-center text-xs text-[#a07a74] pb-6 px-5">
        SB Nail Bar · 632 State St, Santa Barbara · {PHONE}
        <br />
        <a href="/local-business" className="underline">Built by Prime Mind Intelligence</a>
      </footer>

      {/* Sticky book bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#f3ddd8] px-4 py-3 flex gap-3">
        <button onClick={() => openBooking()} className="flex-1 rounded-full bg-[#5b2a26] text-white py-3 font-semibold">💅 Book appointment</button>
        <button onClick={() => setChatOpen(true)} className="flex-1 rounded-full bg-[#f7d9d4] py-3 font-semibold text-[#5b2a26]">💬 Ask Bella AI</button>
      </div>

      {/* Chat */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center" onClick={() => setChatOpen(false)}>
          <div className="bg-white w-full sm:max-w-md h-[85vh] sm:h-[600px] sm:rounded-3xl rounded-t-3xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#5b2a26] text-white px-5 py-4 flex justify-between items-center">
              <div>
                <p className="font-bold">Bella 💅</p>
                <p className="text-xs opacity-80">SB Nail Bar AI receptionist · replies instantly</p>
              </div>
              <button onClick={() => setChatOpen(false)} aria-label="Close chat" className="text-2xl leading-none">×</button>
            </div>
            <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fff8f5]">
              {msgs.map((m, i) => (
                <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.from === "bot" ? "bg-white border border-[#f3ddd8]" : "bg-[#5b2a26] text-white ml-auto"}`}>{m.text}</div>
              ))}
              {step === "service" && (
                <div className="flex flex-wrap gap-2">
                  {SERVICES.slice(0, 6).map((s) => (
                    <button key={s.id} onClick={() => handleChat(s.name)} className="rounded-full bg-[#f7d9d4] px-3 py-2 text-xs font-semibold">{s.name} ${s.price}</button>
                  ))}
                </div>
              )}
              {step === "date" && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {days.slice(0, 4).map((d) => (
                      <button key={d.iso} onClick={() => handleChat(d.label)} className="rounded-full bg-[#f7d9d4] px-3 py-2 text-xs font-semibold">{d.label}</button>
                    ))}
                  </div>
                  <label className="block text-xs font-semibold">📅 Pick any date (next 2 months)
                    <input type="date" min={todayISO} max={maxISO} className="mt-1 w-full rounded-xl border border-[#e8ccc6] p-2 bg-white"
                      onChange={(e) => { if (e.target.value) handleChat(e.target.value); }} />
                  </label>
                </div>
              )}
              {step === "time" && (
                <div className="flex flex-wrap gap-2">
                  {suggestedSlots(draft.dateISO || todayISO, SERVICES.find((s) => s.name === draft.service)?.mins || 30).map((t) => (
                    <button key={t} onClick={() => handleChat(t)} className="rounded-full bg-[#f7d9d4] px-3 py-2 text-xs font-semibold">{t}</button>
                  ))}
                </div>
              )}
              {step === "email" && (
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => handleChat("Skip")} className="rounded-full bg-[#f7d9d4] px-3 py-2 text-xs font-semibold">Skip email</button>
                </div>
              )}
              {step === "done" && booking && (
                <div className="grid gap-2">
                  <a href={`sms:${SMS_NUM}?&body=${smsBody}`} className="rounded-full bg-[#5b2a26] text-white text-center py-3 font-semibold text-sm">📲 Text booking to salon</a>
                  <a href={TEL} className="rounded-full bg-[#f7d9d4] text-center py-3 font-semibold text-sm">📞 Call {PHONE}</a>
                </div>
              )}
              {step === "idle" && (
                <div className="flex flex-wrap gap-2">
                  {["Book a pedicure", "Prices", "Hours", "Walk-ins?"].map((q) => (
                    <button key={q} onClick={() => handleChat(q)} className="rounded-full bg-[#f7d9d4] px-3 py-2 text-xs font-semibold">{q}</button>
                  ))}
                </div>
              )}
            </div>
            <form
              className="p-3 border-t border-[#f3ddd8] flex gap-2"
              onSubmit={(e) => { e.preventDefault(); handleChat(input); setInput(""); }}
            >
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask or book…" className="flex-1 rounded-full border border-[#e8ccc6] px-4 py-3 text-sm" />
              <button type="submit" className="rounded-full bg-[#5b2a26] text-white px-5 font-semibold">Send</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
