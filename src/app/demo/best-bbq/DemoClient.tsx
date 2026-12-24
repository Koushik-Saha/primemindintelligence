"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

const PHONE = "(805) 770-2444";
const TEL = "tel:+18057702444";
const TAX_RATE = 0.0875;
const CART_KEY = "best-bbq-cart-v1";
const ORDER_KEY = "best-bbq-last-order-v1";

type Item = { id: string; name: string; desc: string; price: number; tag?: string; cat: string; keywords: string[] };

// Menu + prices from the official online menu (bestbbqsp.com), checked Dec 2026.
const MENU: Item[] = [
  { id: "tri-tip-sandwich", name: "Tri Tip Sandwich", desc: "Tender tri-tip on toasted garlic bread with sauce — the State Street classic.", price: 15.49, tag: "Most ordered", cat: "Sandwiches", keywords: ["tri tip sandwich", "tri-tip sandwich", "tritip sandwich"] },
  { id: "chicken-sandwich", name: "Chicken Sandwich", desc: "Grilled chicken sandwich, BBQ style.", price: 15.0, cat: "Sandwiches", keywords: ["chicken sandwich"] },
  { id: "hot-link-sandwich", name: "Hot Link Sandwich", desc: "Smoky hot link with just the right snap.", price: 15.0, cat: "Sandwiches", keywords: ["hot link sandwich", "hotlink sandwich"] },
  { id: "chicken-tritip-bowl", name: "Chicken & Tri Tip Bowl", desc: "Chicken and tri-tip with rice and beans.", price: 15.49, tag: "Customer favorite", cat: "Bowls", keywords: ["bowl", "chicken and tri tip", "chicken & tri tip"] },
  { id: "tri-tip-dinner", name: "Tri Tip Dinner", desc: "Tri-tip with beans, garlic bread & 2 salads.", price: 22.0, cat: "Dinners", keywords: ["tri tip dinner", "tri-tip dinner"] },
  { id: "chicken-dinner", name: "Chicken Dinner", desc: "BBQ chicken with beans, garlic bread & 2 salads.", price: 20.0, cat: "Dinners", keywords: ["chicken dinner"] },
  { id: "hotlink-dinner", name: "Hotlink Dinner", desc: "Hot link with beans, garlic bread & 2 salads.", price: 20.0, cat: "Dinners", keywords: ["hotlink dinner", "hot link dinner"] },
  { id: "pork-rib-dinner", name: "Pork Rib Dinner", desc: "Pork ribs with beans, garlic bread & 2 salads.", price: 22.0, cat: "Dinners", keywords: ["pork rib dinner", "pork ribs dinner"] },
  { id: "beef-rib-dinner", name: "Beef Rib Dinner", desc: "Tender beef ribs with beans, garlic bread & 2 salads.", price: 23.0, tag: "Big appetite", cat: "Dinners", keywords: ["beef rib dinner", "beef ribs dinner"] },
  { id: "combo2", name: "Meat Combo (2 Meat)", desc: "Two meats with beans, 2 breads & 2 salads.", price: 24.0, cat: "Meat Combos", keywords: ["2 meat", "two meat", "combo 2"] },
  { id: "combo3", name: "Meat Combo (3 Meat)", desc: "Three meats with beans, 2 breads & 2 salads.", price: 26.0, tag: "Best value", cat: "Meat Combos", keywords: ["3 meat", "three meat", "combo 3", "meat combo"] },
  { id: "combo4", name: "Meat Combo (4 Meat)", desc: "Four meats with beans, 2 breads & 2 salads.", price: 28.0, cat: "Meat Combos", keywords: ["4 meat", "four meat", "combo 4"] },
  { id: "combo5", name: "Meat Combo (5 Meat)", desc: "Five meats with beans, 2 breads & 2 salads.", price: 31.0, cat: "Meat Combos", keywords: ["5 meat", "five meat", "combo 5"] },
  { id: "tri-tip-half", name: "Tri Tip (Half Lb)", desc: "Tender, flavorful half pound of tri-tip.", price: 19.0, cat: "Cooked Meats", keywords: ["half lb", "half pound tri"] },
  { id: "beef-ribs-half", name: "Beef Ribs Half Rack", desc: "Fall-off-the-bone tender beef ribs.", price: 21.0, cat: "Cooked Meats", keywords: ["beef ribs half", "half rack beef"] },
  { id: "pork-ribs-half", name: "Pork Ribs Half Rack", desc: "Charcoal-kissed pork ribs, half rack.", price: 19.0, cat: "Cooked Meats", keywords: ["pork ribs half", "half rack pork"] },
  { id: "family1", name: "Family Deal 1", desc: "Feeds 6–8: 1½ lbs tri-tip, rack of pork ribs, whole chicken, 3 hot links, loaf of bread, 3 lbs sides.", price: 134.99, tag: "Feeds 6–8", cat: "Family Deals", keywords: ["family deal 1", "family 1"] },
  { id: "beer-lager", name: "Beer — Lager (21+)", desc: "Cold lager to pair with tri-tip. ID checked at pickup. Sample price — owner to confirm.", price: 6.0, tag: "21+ · ID at pickup", cat: "Drinks (21+)", keywords: ["beer", "lager", "cerveza"] },
  { id: "beer-ipa", name: "Beer — IPA (21+)", desc: "IPA pairing for ribs & hot links. ID checked at pickup. Sample price — owner to confirm.", price: 7.0, tag: "21+ · ID at pickup", cat: "Drinks (21+)", keywords: ["ipa"] },
  { id: "family2", name: "Family Deal 2", desc: "Feeds 10–12: 2 lbs tri-tip, rack of pork ribs, 2 whole chickens, 6 hot links, 2 loaves, 4 lbs sides.", price: 174.99, tag: "Feeds 10–12", cat: "Family Deals", keywords: ["family deal 2", "family 2", "family deal"] },
];

const CATS = ["Sandwiches", "Bowls", "Dinners", "Meat Combos", "Cooked Meats", "Family Deals", "Drinks (21+)"];

type Msg = { from: "bot" | "user"; text: string };
type View = "menu" | "cart" | "checkout" | "confirmation" | "catering" | "catering-done";
type Order = {
  number: string; name: string; phone: string; pickup: string; notes: string; payment: string;
  lines: { name: string; qty: number; price: number }[];
  subtotal: number; tax: number; total: number; placedAt: string; emailSent?: boolean;
};

const money = (n: number) => `$${n.toFixed(2)}`;

function dateBounds() {
  const today = new Date();
  const max = new Date(today); max.setDate(max.getDate() + 60);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { min: fmt(today), max: fmt(max) };
}

export default function DemoClient() {
  const [lang, setLang] = useState<"en" | "es">("en");
  const [owner, setOwner] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "Hey! I'm Smoky, your Best BBQ assistant 🔥 Ask about the menu, hours or catering — or say “add tri tip sandwich” to start an order." },
  ]);
  const chatRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("menu");
  const [order, setOrder] = useState<Order | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", pickup: "ASAP (20–30 min)", scheduled: "", notes: "", payment: "Pay at pickup" });
  const [cater, setCater] = useState({ name: "", phone: "", email: "", date: "", time: "12:00", guests: "", notes: "" });
  const [caterNumber, setCaterNumber] = useState("");
  const [caterEmailSent, setCaterEmailSent] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [soldOut, setSoldOut] = useState<Record<string, boolean>>({});
  const [ageOk, setAgeOk] = useState(false);
  const [tableNo, setTableNo] = useState("");
  const [platterPeople, setPlatterPeople] = useState(8);
  const [slot, setSlot] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [toast, setToast] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function showToast(text: string) {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }
  function scrollToId(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const bounds = useMemo(dateBounds, []);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as Record<string, number>;
        const clean: Record<string, number> = {};
        MENU.forEach((i) => { if (parsed[i.id] > 0) clean[i.id] = Math.min(99, Math.floor(parsed[i.id])); });
        setCart(clean);
      }
      const savedOrder = localStorage.getItem(ORDER_KEY);
      if (savedOrder) setOrder(JSON.parse(savedOrder) as Order);
    } catch { /* ignore */ }
    const params = new URLSearchParams(window.location.search);
    const t = (params.get("table") || "").replace(/[^0-9A-Za-z-]/g, "").slice(0, 8);
    if (t) {
      setTableNo(t);
      setForm((f) => ({ ...f, notes: f.notes ? f.notes : `Table ${t}` }));
      setTimeout(() => showToast(`📱 You're ordering from Table ${t} — add items and checkout, kitchen sees your table.`), 400);
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tableLink = useMemo(() => {
    const base = "https://www.primemindintelligence.com/demo/best-bbq";
    return tableNo.trim() ? `${base}?table=${encodeURIComponent(tableNo.trim())}#menu` : `${base}#menu`;
  }, [tableNo]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(tableLink, { width: 320, margin: 2, color: { dark: "#2A1408", light: "#FFFFFF" } })
      .then((url) => { if (!cancelled) setQrUrl(url); })
      .catch(() => { if (!cancelled) setQrUrl(""); });
    return () => { cancelled = true; };
  }, [tableLink]);

  function startTableOrder() {
    const t = tableNo.trim() || "1";
    setTableNo(t);
    setForm((f) => ({ ...f, notes: f.notes.includes(`Table ${t}`) ? f.notes : (f.notes ? `${f.notes} · Table ${t}` : `Table ${t}`) }));
    showToast(`📱 Table ${t} set — pick your food, checkout, kitchen sees Table ${t}.`);
    scrollToId("menu");
  }

  useEffect(() => {
    if (hydrated) { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ } }
  }, [cart, hydrated]);

  const subtotal = useMemo(() => MENU.reduce((s, i) => s + (cart[i.id] || 0) * i.price, 0), [cart]);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const count = MENU.reduce((s, i) => s + (cart[i.id] || 0), 0);
  const cartLines = MENU.filter((i) => cart[i.id]);

  function add(id: string, n = 1, silent = false) {
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + n) }));
    if (!silent && n > 0) {
      const item = MENU.find((i) => i.id === id);
      if (item) showToast(`✅ Added ${n > 1 ? `${n} × ` : ""}${item.name} — tap View cart below to checkout.`);
    }
  }
  function setQty(id: string, qty: number) {
    setCart((c) => { const next = { ...c }; if (qty <= 0) delete next[id]; else next[id] = Math.min(99, qty); return next; });
  }

  async function notify(payload: Record<string, unknown>): Promise<boolean> {
    try {
      const res = await fetch("/api/demo/best-bbq/order", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      return Boolean(data?.emailSent);
    } catch { return false; }
  }

  async function placeOrder() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Please enter your name.";
    if (form.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a valid phone number.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "That email looks incomplete.";
    if (form.pickup === "Scheduled" && (!slot || !slotDate)) e.scheduled = "Pick a pickup date and slot.";
    if (cartLines.some((i) => i.cat.includes("21+")) && !ageOk) e.age = "Please confirm you are 21+ — ID checked at pickup.";
    if (cartLines.length === 0) e.cart = "Your cart is empty.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setPlacing(true);
    const placed: Order = {
      number: "BBQ-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      name: form.name.trim(), phone: form.phone.trim(),
      pickup: form.pickup === "Scheduled" ? `Pre-order: ${slotDate} at ${slot}` : form.pickup,
      notes: form.notes.trim(), payment: form.payment,
      lines: cartLines.map((i) => ({ name: i.name, qty: cart[i.id], price: i.price })),
      subtotal, tax, total, placedAt: new Date().toLocaleString(),
    };
    placed.emailSent = await notify({ kind: "order", ...placed, email: form.email.trim() || undefined });
    setOrder(placed);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(placed)); } catch { /* ignore */ }
    setCart({});
    setPlacing(false);
    setView("confirmation");
  }

  async function submitCatering() {
    const e: Record<string, string> = {};
    if (!cater.name.trim()) e.cname = "Please enter your name.";
    if (cater.phone.replace(/\D/g, "").length < 7) e.cphone = "Please enter a valid phone number.";
    if (!cater.date) e.cdate = "Pick an event date (up to 60 days out).";
    if (cater.date && (cater.date < bounds.min || cater.date > bounds.max)) e.cdate = "Date must be within the next 60 days.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setPlacing(true);
    const number = "CAT-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const sent = await notify({ kind: "catering", number, ...cater, email: cater.email.trim() || undefined });
    setCaterNumber(number);
    setCaterEmailSent(sent);
    setPlacing(false);
    setView("catering-done");
  }

  function reply(qRaw: string): string {
    const q = qRaw.toLowerCase();
    const es = lang === "es" || /hola|gracias|cuánto|cuanto|horario|dónde|donde|quiero|tienen/.test(q);
    const t = (en: string, sp: string) => (es ? sp : en);
    if (/(cater|party|event|office|people|guests|fiesta|evento|personas)/.test(q)) {
      setTimeout(() => setView("catering"), 500);
      return t(
        "We cater 🔥 Family Deal 1 feeds 6–8 ($134.99), Family Deal 2 feeds 10–12 ($174.99). Opening the catering form — pick any date in the next 60 days.",
        "¡Hacemos catering! 🔥 Abriendo el formulario — elige cualquier fecha en los próximos 60 días."
      );
    }
    if (/(checkout|check out|pay|cart|pagar|carrito)/.test(q)) {
      setTimeout(() => setView("cart"), 400);
      return t("Opening your cart 🛒 Tap Checkout, add name and phone, place your pickup order.",
               "Abriendo tu carrito 🛒 Toca Checkout y confirma tu orden.");
    }
    if (/(add|order|want|quiero|agrega|dame|pon)/.test(q)) {
      const found = MENU.filter((i) => i.keywords.some((k) => q.includes(k)));
      // avoid double-adding generic "family deal" + specific
      const uniq = found.filter((i, idx) => !(i.id === "family2" && found.some((f) => f.id === "family1") && idx > 0 && !q.includes("family deal 2")));
      if (uniq.length) {
        uniq.forEach((i) => add(i.id, 1, true));
        const names = uniq.map((i) => i.name).join(", ");
        return t(`Added ${names} ✅ Tap the cart button below to checkout for pickup. Anything else?`,
                 `Agregué ${names} ✅ Toca el carrito abajo para confirmar. ¿Algo más?`);
      }
    }
    if (/(hour|open|close|horario|abierto|cierra)/.test(q))
      return t("Open every day 10:30 AM – 8:00 PM at 716 State St. Come hungry 🔥",
               "Abrimos todos los días 10:30 AM – 8:00 PM en 716 State St 🔥");
    if (/(where|location|address|parking|directions|dónde|donde)/.test(q))
      return t("716 State St, Santa Barbara, CA 93101 — right downtown. Tap Directions on this page for the map.",
               "716 State St, Santa Barbara, CA 93101 — en el centro. Toca Directions para el mapa.");
    if (/(tri.?tip)/.test(q))
      return t("Tri-tip is our star ⭐ Sandwich $15.49, Dinner $22.00, Chicken & Tri Tip Bowl $15.49. Say “add tri tip sandwich” to start.",
               "El tri-tip es nuestra estrella ⭐ Sándwich $15.49, Dinner $22.00. Di “quiero tri tip sandwich”.");
    if (/(family|feed|group)/.test(q))
      return t("Family Deal 1 feeds 6–8 for $134.99; Family Deal 2 feeds 10–12 for $174.99 — tri-tip, ribs, chicken, hot links, bread & sides.",
               "Family Deal 1 para 6–8 personas $134.99; Family Deal 2 para 10–12 $174.99.");
    if (/(menu|price|cost|how much|cuánto|precio|menú)/.test(q))
      return t("Favorites: Tri Tip Sandwich $15.49 · Bowl $15.49 · 3 Meat Combo $26.00 · Beef Rib Dinner $23.00. Full menu on this page 👇",
               "Favoritos: Tri Tip Sandwich $15.49 · Bowl $15.49 · 3 Meat Combo $26.00 👇");
    if (/(table \d|qr)/.test(q))
      return t("Table ordering noted 📱 Add items here or from the menu, checkout, and the kitchen sees your table number — no counter line.",
               "Pedido de mesa anotado 📱 Agrega platillos y confirma.");
    if (/(busy|wait|line|how long)/.test(q))
      return t("Weekends get busy 🔴 Sample live board: ~25 min pickup wait. Pre-order a slot at checkout to skip the line.",
               "Fines de semana hay fila 🔴 Espera ~25 min. Reserva tu hora al pagar.");
    if (/(beer|ipa|lager|cerveza|alcohol)/.test(q) && !/(add|want|quiero)/.test(q))
      return t("Full bar here 🍺 Lager pairs with tri-tip, IPA with ribs/hot links. Say “add beer” — 21+, ID at pickup, no alcohol delivery.",
               "Tenemos bar 🍺 Di “quiero cerveza” — 21+, ID al recoger.");
    if (/(spicy|hot sauce|sauce)/.test(q))
      return t("Careful — our spicy BBQ sauce is actually spicy 🌶️ Half & Half is the crowd favorite. Ask at pickup!",
               "Cuidado — la salsa picante sí pica 🌶️");
    if (/(phone|call|number|teléfono|llamar)/.test(q))
      return t(`Call us at ${PHONE}.`, `Llámanos al ${PHONE}.`);
    if (/(thank|gracias)/.test(q)) return t("Anytime! See you on State Street 🔥", "¡De nada! Nos vemos en State Street 🔥");
    if (/(hi|hello|hola|hey)/.test(q))
      return t("Hey! Hungry? Tri-tip sandwich is the move — or ask me about catering.",
               "¡Hola! ¿Hambre? El tri-tip sandwich es la mejor opción.");
    return t(`Good question — call ${PHONE} and we'll help fast. Or ask me about menu, hours, tri-tip or catering.`,
             `Buena pregunta — llama al ${PHONE}.`);
  }

  function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q) return;
    setInput("");
    setMsgs((m) => [...m, { from: "user", text: q }, { from: "bot", text: reply(q) }]);
    setTimeout(() => chatRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 60);
  }

  const chips = ["Add tri tip sandwich", "Menu & prices", "Catering for 30 people", "Are you open?", "Family deals"];

  return (
    <div className="bg-[#FFF6EC] text-[#2A1408] min-h-screen">
      <header className="relative overflow-hidden bg-gradient-to-b from-[#3A1A0C] via-[#6B2A12] to-[#A64B1F] text-white">
        <div className="max-w-5xl mx-auto px-5 py-14 sm:py-20 text-center">
          <p className="tracking-[0.25em] uppercase text-[11px] font-black text-[#FFC98A] mb-4">716 State St · Santa Barbara</p>
          <h1 className="text-5xl sm:text-7xl font-black leading-[0.95] mb-4">Best BBQ 🔥</h1>
          <p className="text-lg sm:text-2xl font-semibold text-[#FFE3C2] max-w-2xl mx-auto mb-3">
            Santa Maria-style tri-tip, ribs &amp; hot links — slow-cooked, generous, right downtown.
          </p>
          <p className="text-white/85 mb-8">Open daily 10:30 AM – 8 PM · {PHONE}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => scrollToId("menu")} className="px-7 py-3.5 rounded-full bg-white text-[#6B2A12] font-black shadow-lg active:scale-95 transition">Order pickup</button>
            <a href={TEL} className="px-7 py-3.5 rounded-full bg-[#2E7D32] text-white font-black shadow-lg">📞 Call us</a>
            <button type="button" onClick={() => scrollToId("assistant")} className="px-7 py-3.5 rounded-full border-2 border-white/70 text-white font-black active:scale-95 transition">💬 Ask Smoky AI</button>
          </div>
          {tableNo && <p className="mt-6 inline-block px-5 py-2.5 rounded-full bg-[#2E7D32] text-white font-black">📱 Ordering from Table {tableNo}</p>}
          <p className="mt-8 text-sm text-[#FFE3C2]">⭐ <b>4.2 on Google (285 reviews)</b> · 4.5 on Uber Eats (500+ ratings)</p>
          <div className="mt-5 inline-flex flex-wrap justify-center gap-2 text-sm font-bold">
            <span className="px-4 py-2 rounded-full bg-white/15 border border-white/25">🔴 Weekend busy · pickup wait ~25 min <span className="font-semibold text-[#FFC98A]">(live sample)</span></span>
            <span className="px-4 py-2 rounded-full bg-white/15 border border-white/25">🍺 Full bar · beer pairing in cart (21+)</span>
            <span className="px-4 py-2 rounded-full bg-white/15 border border-white/25">📱 QR table ordering ready</span>
          </div>
        </div>
      </header>

      <section id="menu" className="max-w-5xl mx-auto px-5 py-14 scroll-mt-4">
        <h2 className="text-3xl sm:text-4xl font-black text-center mb-2">Menu</h2>
        <p className="text-center text-[#8A6248] mb-10 text-sm">Dinners &amp; combos come with beans, garlic bread &amp; salads. Prices from our online menu — confirm in store.</p>
        {CATS.map((cat) => (
          <div key={cat} className="mb-10">
            <h3 className="text-xl font-black mb-4 text-[#6B2A12]">{cat}</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {MENU.filter((i) => i.cat === cat).map((i) => (
                <article key={i.id} className="bg-white rounded-3xl p-5 shadow-sm border border-[#F2DFC8] flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-black text-lg">{i.name}</h4>
                    <span className="font-black text-[#A64B1F] whitespace-nowrap">{money(i.price)}</span>
                  </div>
                  {i.tag && <span className="mt-1 w-fit text-[11px] font-black uppercase tracking-wider bg-[#FFE3B3] text-[#8A4B00] px-2.5 py-1 rounded-full">{i.tag}</span>}
                  <p className="text-[#6B4A33] text-sm mt-2 flex-1">{i.desc}</p>
                  {soldOut[i.id] ? (
                    <span className="mt-4 self-start px-5 py-2.5 rounded-full bg-[#E8DDD2] text-[#8A6248] font-black text-sm">86'd today — sold out</span>
                  ) : (
                    <button onClick={() => add(i.id)} className="mt-4 self-start px-5 py-2.5 rounded-full bg-[#A64B1F] text-white font-bold text-sm active:scale-95 transition">
                      + Add to order{cart[i.id] ? ` (${cart[i.id]})` : ""}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-4 bg-[#2A1408] text-[#FFE3C2] rounded-3xl p-6">
          <h3 className="font-black text-xl mb-3">🛒 Your cart</h3>
          {cartLines.length === 0 ? (
            <p className="text-[#FFE3C2]/70 text-sm">Cart is empty. Tap “Add to order” — or ask Smoky below — then checkout for pickup.</p>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                {cartLines.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3">
                    <span className="flex-1">{i.name}</span>
                    <span className="flex items-center gap-2">
                      <button aria-label={`Remove one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] - 1)} className="w-8 h-8 rounded-full bg-white/10 font-black">−</button>
                      <b className="w-5 text-center">{cart[i.id]}</b>
                      <button aria-label={`Add one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] + 1)} className="w-8 h-8 rounded-full bg-white/10 font-black">+</button>
                    </span>
                    <span className="w-16 text-right">{money(cart[i.id] * i.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/15 mt-4 pt-3 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                <div className="flex justify-between text-[#FFE3C2]/70"><span>Tax (est. 8.75%)</span><span>{money(tax)}</span></div>
                <div className="flex justify-between font-black text-lg"><span>Total</span><span>{money(total)}</span></div>
              </div>
              <button onClick={() => setView("checkout")} className="mt-4 w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#E07B2A] text-white font-black active:scale-95 transition">Checkout → {money(total)}</button>
              <button onClick={() => { setCart({}); showToast("Cart cleared."); }} className="ml-3 text-sm underline text-[#FFE3C2]/70">Clear cart</button>
            </>
          )}
        </div>
      </section>

      {/* Advanced weekend system */}
      <section className="max-w-5xl mx-auto px-5 pb-14 grid md:grid-cols-3 gap-5">
        <article className="bg-white rounded-3xl p-6 border border-[#F2DFC8] shadow-sm">
          <h2 className="text-xl font-black mb-2">📱 QR table ordering</h2>
          <p className="text-sm text-[#6B4A33] mb-3">Pick a table — the QR code below is real. Scan it and this page opens with that table already set, no counter line.</p>
          <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Choose table number">
            {[1,2,3,4,5,6,7,8,9,10,11,12].map((n) => (
              <button type="button" key={n} onClick={() => { setTableNo(String(n)); showToast(`Table ${n} selected — QR updated.`); }}
                className={`w-11 h-11 rounded-full font-black border active:scale-95 transition ${tableNo === String(n) ? "bg-[#A64B1F] text-white border-[#A64B1F]" : "bg-white border-[#EAD2B4] text-[#6B2A12]"}`}>{n}</button>
            ))}
          </div>
          <div className="flex gap-2 mb-4">
            <input value={tableNo} onChange={(e)=>setTableNo(e.target.value.replace(/[^0-9A-Za-z-]/g,"").slice(0,8))} placeholder="Table #" inputMode="numeric" aria-label="Table number" className="flex-1 min-w-0 px-4 py-3 rounded-full border border-[#EAD2B4] outline-none" />
            <button type="button" onClick={startTableOrder} className="px-5 py-3 rounded-full bg-[#A64B1F] text-white font-black text-sm active:scale-95 transition">Order from table{tableNo ? ` ${tableNo}` : ""}</button>
          </div>
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt={`QR code to order from table ${tableNo || "—"}`} className="w-44 h-44 mx-auto rounded-2xl border border-[#F2DFC8] bg-white p-2" />
          ) : (
            <div className="w-44 h-44 mx-auto rounded-2xl border border-[#F2DFC8] bg-[#FFF1DE] flex items-center justify-center text-sm font-bold text-[#8A6248]">Generating QR…</div>
          )}
          <p className="text-center text-xs text-[#8A6248] mt-3 break-all">{tableLink}</p>
          <div className="flex gap-2 mt-4">
            <button type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(tableLink); showToast("🔗 Table link copied — paste it anywhere."); }
              catch { showToast("Copy failed — long-press the link above to copy."); }
            }} className="flex-1 py-3 rounded-full bg-[#FFF1DE] border border-[#EAD2B4] font-black text-sm active:scale-95 transition">Copy table link</button>
            <a href={tableLink} className="flex-1 py-3 rounded-full bg-[#2E7D32] text-white font-black text-sm text-center active:scale-95 transition">Open table link</a>
          </div>
        </article>
        <article className="bg-[#6B2A12] text-white rounded-3xl p-6">
          <h2 className="text-xl font-black mb-2">👨‍👩‍👧‍👦 Group platter builder</h2>
          <p className="text-sm text-white/85 mb-4">How many people? We size the platter so nobody leaves hungry.</p>
          <div className="flex items-center gap-3 mb-4">
            <button onClick={()=>setPlatterPeople(Math.max(2,platterPeople-1))} className="w-10 h-10 rounded-full bg-white/15 font-black text-lg">−</button>
            <b className="text-2xl w-16 text-center">{platterPeople}</b>
            <button onClick={()=>setPlatterPeople(Math.min(60,platterPeople+1))} className="w-10 h-10 rounded-full bg-white/15 font-black text-lg">+</button>
            <span className="text-sm">people</span>
          </div>
          <p className="text-sm mb-4">{platterPeople<=8 ? "Family Deal 1 — feeds 6–8 · $134.99" : platterPeople<=12 ? "Family Deal 2 — feeds 10–12 · $174.99" : `${Math.ceil(platterPeople/12)} × Family Deal 2 — feeds ${Math.ceil(platterPeople/12)*10}–${Math.ceil(platterPeople/12)*12} · ${money(Math.ceil(platterPeople/12)*174.99)}`}</p>
          <button onClick={()=>{ if(platterPeople<=8) add("family1",1,true); else add("family2", Math.ceil(platterPeople/12), true); showToast(`👨‍👩‍👧‍👦 Platter for ${platterPeople} added — review your cart.`); setView("cart"); }} className="px-6 py-3 rounded-full bg-white text-[#6B2A12] font-black">Add platter to cart</button>
        </article>
        <article className="bg-white rounded-3xl p-6 border border-[#F2DFC8] shadow-sm">
          <h2 className="text-xl font-black mb-2">🍺 Weekend &amp; happy hour</h2>
          <ul className="text-sm text-[#6B4A33] space-y-2 mb-4">
            <li>⭐ Happy-hour tri-tip sandwich + beer — customers mention it in reviews; confirm current deal in store.</li>
            <li>🔥 Weekend: pre-order pickup slots so you skip the line.</li>
            <li>🍺 Beer pairing suggested in cart &amp; chat — 21+, ID at pickup, no alcohol delivery.</li>
          </ul>
          <button type="button" onClick={()=>add("beer-lager")} className="px-6 py-3 rounded-full bg-[#2E7D32] text-white font-black active:scale-95 transition">Add beer pairing (21+) · $6.00</button>
        </article>
      </section>

      <section id="assistant" className="bg-[#FFF1DE] border-y border-[#F2DFC8] scroll-mt-4">
        <div className="max-w-3xl mx-auto px-5 py-14">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
            <h2 className="text-3xl font-black">💬 Ask Smoky — AI assistant</h2>
            <div className="flex rounded-full bg-white border border-[#EAD2B4] p-1 text-sm font-bold">
              {(["en", "es"] as const).map((l) => (
                <button key={l} onClick={() => { setLang(l); showToast(l === "es" ? "Español activado — pregúntale a Smoky." : "English on — ask Smoky anything."); }} className={`px-4 py-1.5 rounded-full ${lang === l ? "bg-[#A64B1F] text-white" : "text-[#8A6248]"}`}>{l === "en" ? "English" : "Español"}</button>
              ))}
            </div>
          </div>
          <p className="text-[#8A6248] text-sm mb-6">Menu, hours, catering, directions — anytime. Smoky can build your pickup order too.</p>
          <div ref={chatRef} className="bg-white rounded-3xl border border-[#F2DFC8] shadow-sm h-80 overflow-y-auto p-4 space-y-3">
            {msgs.map((m, idx) => (
              <div key={idx} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed ${m.from === "user" ? "bg-[#A64B1F] text-white rounded-br-md" : "bg-[#FFF1DE] rounded-bl-md"}`}>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {chips.map((c) => (
              <button key={c} onClick={() => send(c)} className="px-4 py-2 rounded-full bg-white border border-[#EAD2B4] text-sm font-semibold active:scale-95 transition">{c}</button>
            ))}
          </div>
          <form className="flex gap-2 mt-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input value={input} onChange={(e) => setInput(e.target.value)}
              placeholder={lang === "es" ? "Pregunta algo… ej. quiero tri tip sandwich" : "Ask something… e.g. add a 3 meat combo"}
              className="flex-1 min-w-0 px-5 py-3.5 rounded-full border border-[#EAD2B4] bg-white text-[15px] outline-none focus:border-[#A64B1F]" />
            <button type="submit" className="px-6 py-3.5 rounded-full bg-[#2E7D32] text-white font-black">Send</button>
          </form>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-5 py-14 grid sm:grid-cols-2 gap-5">
        <article className="bg-[#6B2A12] text-white rounded-3xl p-7">
          <h2 className="text-2xl font-black mb-3">🎉 Catering &amp; family deals</h2>
          <p className="text-white/85 mb-5">Office lunch, party, game day — Family Deal 1 feeds 6–8 ($134.99), Family Deal 2 feeds 10–12 ($174.99). Pick any date in the next 60 days.</p>
          <button onClick={() => setView("catering")} className="px-6 py-3 rounded-full bg-white text-[#6B2A12] font-black">Plan catering →</button>
        </article>
        <article className="bg-white rounded-3xl p-7 border border-[#F2DFC8] shadow-sm">
          <h2 className="text-2xl font-black mb-3">📍 Visit us</h2>
          <p className="text-[#6B4A33] mb-1"><b>716 State St</b>, Santa Barbara, CA 93101</p>
          <p className="text-[#6B4A33] mb-1">Open daily <b>10:30 AM – 8:00 PM</b></p>
          <p className="text-[#6B4A33] mb-5">{PHONE} · Instagram @best_bbq</p>
          <div className="flex flex-wrap gap-3">
            <a href="https://www.google.com/maps/search/?api=1&query=Best+BBQ+716+State+St+Santa+Barbara+CA" target="_blank" rel="noreferrer" className="px-6 py-3 rounded-full bg-[#A64B1F] text-white font-black">Directions →</a>
            <a href="https://www.instagram.com/best_bbq/" target="_blank" rel="noreferrer" className="px-6 py-3 rounded-full bg-white border border-[#EAD2B4] font-black text-[#6B2A12]">Instagram</a>
          </div>
        </article>
      </section>

      <section className="max-w-5xl mx-auto px-5 pb-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-4xl font-black mb-3">Customers say it best ⭐</h2>
          <p className="text-[#6B4A33]"><b className="text-[#2A1408]">4.2 ★ from 285 Google reviews</b> · 4.5 on Uber Eats (500+ ratings)</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { name: "Carolyn", source: "Google · Oct 2026", quote: "Five stars for Best BBQ Santa Barbara! The tri-tip sandwich was delicious… Good food, a great deal, and someone who makes your visit memorable are a winning combination." },
            { name: "Robbin L.", source: "Uber Eats · Jun 2026", quote: "Loved the potato salad, different but delicious, the coleslaw, and the beans! The beef ribs were… crunchy on the outside, tender on the inside." },
            { name: "Azael P.", source: "Uber Eats", quote: "Best sandwich ever" },
            { name: "DoorDash customer", source: "DoorDash", quote: "Absolutely delicious barbecue. The Tri-Tip is tender, flavorful, and cooked perfectly every time… My favorite barbecue spot in Santa Barbara!" },
            { name: "DoorDash customer", source: "DoorDash", quote: "So good! Tri-tip is DIVINE and so nice to feel like you get a decent amount of meat. I also love all their sauces." },
            { name: "Amy", source: "Google", quote: "We had the chicken, tri tip, ribs, beans, potato salad and macaroni salad with the delicious toasted bread… everything was delicious." },
          ].map((r, idx) => (
            <article key={idx} className="bg-white rounded-3xl p-6 border border-[#F2DFC8] shadow-sm flex flex-col">
              <span className="text-[#F59E0B] tracking-wide mb-3" aria-label="5 out of 5 stars">★★★★★</span>
              <p className="text-[#3D2412] leading-relaxed flex-1">“{r.quote}”</p>
              <p className="mt-4 text-sm"><b>{r.name}</b> <span className="text-[#6B4A33]">· {r.source}</span></p>
            </article>
          ))}
        </div>
        <p className="text-center mt-8">
          <a href="https://www.google.com/maps/search/?api=1&query=Best+BBQ+716+State+St+Santa+Barbara+CA" target="_blank" rel="noreferrer" className="inline-block px-6 py-3 rounded-full bg-[#A64B1F] text-white font-black">Read more on Google →</a>
        </p>
      </section>

      <section className="bg-[#2A1408] text-[#FFE3C2]">
        <div className="max-w-5xl mx-auto px-5 py-8">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-base font-bold text-[#FFE3C2]/80">For the owner</h2>
            <button onClick={() => setOwner(!owner)} className="text-sm underline text-[#FFE3C2]/70">{owner ? "Hide" : "Owner view"}</button>
          </div>
          {owner && (
            <div className="grid sm:grid-cols-3 gap-4 mt-8">
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">🤖 Agent-ready ordering <span className="text-xs text-[#FFC98A]">(sample)</span></h3>
                <p className="text-sm text-[#FFE3C2]/80 leading-relaxed">Three State Street restaurants already take AI-agent orders. This page + Smoky puts Best BBQ in that group — customers order in chat, you get the ticket by email.</p>
              </article>
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">🚫 86'd / sold-out toggle</h3>
                <p className="text-sm text-[#FFE3C2]/80 mb-3">Ran out on a busy Saturday? One tap and the item stops selling everywhere — site, chat, QR.</p>
                <div className="flex flex-wrap gap-2">
                  {MENU.map((i)=>(
                    <button key={i.id} onClick={()=>{ const nowOut=!soldOut[i.id]; setSoldOut(v=>({...v,[i.id]:nowOut})); if(nowOut) setQty(i.id,0); showToast(nowOut?`🚫 ${i.name} 86ed — stopped selling on menu, chat & QR.`:`✅ ${i.name} back on sale.`); }} className={`px-3 py-1.5 rounded-full text-xs font-bold ${soldOut[i.id]?"bg-red-500 text-white":"bg-white/10"}`}>{i.name}{soldOut[i.id]?" · 86'd":""}</button>
                  ))}
                </div>
                <p className="text-sm text-[#FFE3C2]/80 mt-3">Live busy board: 🔴 ~25 min wait · 14 orders in kitchen · 3 catering today <span className="text-[#FFC98A]">(sample)</span></p>
              </article>
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">⭐ Review replies <span className="text-xs text-[#FFC98A]">(sample)</span></h3>
                <p className="text-sm text-[#FFE3C2]/80 leading-relaxed">Every Google review answered in your voice, happy customers asked back. 4.2★ with 285 reviews is a base to build on — replies move the needle.</p>
              </article>
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">📈 Weekly report <span className="text-xs text-[#FFC98A]">(sample data)</span></h3>
                <ul className="text-sm text-[#FFE3C2]/80 space-y-1.5">
                  <li>AI chats: 164 · Orders started: 71</li>
                  <li>Catering inquiries: 6</li>
                  <li>New reviews: 9 · Rating 4.3 ⭐</li>
                  <li>Top question: “family deal?” → feature it bigger.</li>
                </ul>
              </article>
            </div>
          )}
        </div>
      </section>

      {count > 0 && view === "menu" && (
        <button onClick={() => setView("cart")} className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40 px-6 py-4 rounded-full bg-[#2E7D32] text-white font-black shadow-2xl flex items-center justify-between active:scale-[0.98] transition">
          <span>🛒 View cart · {count} item{count === 1 ? "" : "s"}</span><span>{money(total)}</span>
        </button>
      )}
      {count === 0 && order && view === "menu" && (
        <button onClick={() => setView("confirmation")} className="fixed bottom-4 right-4 z-40 px-5 py-3 rounded-full bg-[#2A1408] text-[#FFE3C2] font-bold shadow-2xl text-sm">✅ Last order {order.number}</button>
      )}

      {view !== "menu" && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
          <div className="bg-[#FFF6EC] w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 pb-8">
            {view === "cart" && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">🛒 Your cart</h2>
                  <button onClick={() => setView("menu")} className="px-4 py-2 rounded-full bg-white border border-[#EAD2B4] font-bold text-sm">← Back</button>
                </div>
                {cartLines.length === 0 ? (
                  <div className="text-center py-10"><p className="text-5xl mb-3">🔥</p><p className="font-bold mb-5">Your cart is empty.</p>
                    <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#A64B1F] text-white font-black">See menu</button></div>
                ) : (
                  <>
                    <ul className="space-y-3">
                      {cartLines.map((i) => (
                        <li key={i.id} className="bg-white rounded-2xl border border-[#F2DFC8] p-4">
                          <div className="flex justify-between gap-3"><b>{i.name}</b><span className="font-black text-[#A64B1F]">{money(cart[i.id] * i.price)}</span></div>
                          <p className="text-sm text-[#8A6248]">{money(i.price)} each</p>
                          <div className="flex items-center gap-3 mt-3">
                            <button aria-label={`Remove one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] - 1)} className="w-9 h-9 rounded-full bg-[#FFF1DE] font-black text-lg">−</button>
                            <b className="w-6 text-center">{cart[i.id]}</b>
                            <button aria-label={`Add one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] + 1)} className="w-9 h-9 rounded-full bg-[#FFF1DE] font-black text-lg">+</button>
                            <button onClick={() => setQty(i.id, 0)} className="ml-auto text-sm underline text-[#A64B1F] font-semibold">Remove</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 space-y-1 text-[15px]">
                      <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                      <div className="flex justify-between text-[#8A6248]"><span>Tax (est. 8.75%)</span><span>{money(tax)}</span></div>
                      <div className="flex justify-between font-black text-xl border-t border-[#EAD2B4] pt-2"><span>Total</span><span>{money(total)}</span></div>
                    </div>
                    <button onClick={() => setView("checkout")} className="mt-6 w-full py-4 rounded-full bg-[#2E7D32] text-white font-black text-lg">Checkout → {money(total)}</button>
                    <button onClick={() => { setCart({}); showToast("Cart cleared."); }} className="mt-3 w-full text-sm underline text-[#8A6248]">Clear cart</button>
                  </>
                )}
              </>
            )}

            {view === "checkout" && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">Checkout</h2>
                  <button onClick={() => setView("cart")} className="px-4 py-2 rounded-full bg-white border border-[#EAD2B4] font-bold text-sm">← Cart</button>
                </div>
                {cartLines.length === 0 ? (
                  <div className="text-center py-10"><p className="font-bold mb-5">Cart is empty — add something tasty first 🔥</p>
                    <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#A64B1F] text-white font-black">See menu</button></div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); placeOrder(); }} className="space-y-4">
                    <div className="bg-white rounded-2xl border border-[#F2DFC8] p-4 text-sm space-y-1">
                      {cartLines.map((i) => (<div key={i.id} className="flex justify-between"><span>{cart[i.id]} × {i.name}</span><span>{money(cart[i.id] * i.price)}</span></div>))}
                      <div className="flex justify-between text-[#8A6248]"><span>Tax (est.)</span><span>{money(tax)}</span></div>
                      <div className="flex justify-between font-black text-base border-t border-[#F2DFC8] pt-2"><span>Total at pickup</span><span>{money(total)}</span></div>
                    </div>
                    <label className="block"><span className="font-bold text-sm">Your name *</span>
                      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Alex" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" />
                      {errors.name && <span className="text-sm text-red-700 font-semibold">{errors.name}</span>}</label>
                    <label className="block"><span className="font-bold text-sm">Phone *</span>
                      <input type="tel" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(805) 555-0123" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" />
                      {errors.phone && <span className="text-sm text-red-700 font-semibold">{errors.phone}</span>}</label>
                    <label className="block"><span className="font-bold text-sm">Email for confirmation (optional)</span>
                      <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" />
                      {errors.email && <span className="text-sm text-red-700 font-semibold">{errors.email}</span>}</label>
                    <fieldset><legend className="font-bold text-sm mb-2">Pickup time</legend>
                      <div className="flex gap-2">
                        {["ASAP (20–30 min)", "Scheduled"].map((p) => (
                          <button type="button" key={p} onClick={() => setForm({ ...form, pickup: p })} className={`flex-1 py-3 rounded-full font-bold text-sm border ${form.pickup === p ? "bg-[#A64B1F] text-white border-[#A64B1F]" : "bg-white border-[#EAD2B4]"}`}>{p}</button>
                        ))}
                      </div>
                      {form.pickup === "Scheduled" && (<>
                        <label className="block mt-3"><span className="font-bold text-sm">Pickup date</span>
                          <input type="date" min={bounds.min} max={bounds.max} value={slotDate} onChange={(e)=>setSlotDate(e.target.value)} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none" /></label>
                        <p className="text-xs text-[#8A6248] mt-3 mb-2">Weekend pre-order slots — capacity shown, full slots close automatically (sample capacity):</p>
                        <div className="grid grid-cols-3 gap-2">
                          {["11:30 AM","12:00 PM","12:30 PM","1:00 PM","5:30 PM","6:00 PM","6:30 PM","7:00 PM","7:30 PM"].map((sl,idx)=>{
                            const left=[0,3,5,2,6,4,1,5,3][idx];
                            return <button type="button" key={sl} disabled={left===0} onClick={()=>setSlot(sl)} className={`py-2.5 rounded-2xl text-sm font-bold border ${left===0?"bg-[#EDE3D8] text-[#B09A86] line-through":slot===sl?"bg-[#A64B1F] text-white border-[#A64B1F]":"bg-white border-[#EAD2B4]"}`}>{sl}<span className="block text-[11px] font-semibold">{left===0?"Full":left+" spots"}</span></button>;
                          })}
                        </div>
                        {errors.scheduled && <span className="text-sm text-red-700 font-semibold">{errors.scheduled}</span>}</>)}
                    </fieldset>
                    <label className="block"><span className="font-bold text-sm">Notes (optional)</span>
                      <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Extra sauce, sauce on the side…" rows={2} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" /></label>
                    <fieldset><legend className="font-bold text-sm mb-2">Payment</legend>
                      <div className="flex gap-2">
                        {["Pay at pickup", "Card at pickup"].map((p) => (
                          <button type="button" key={p} onClick={() => setForm({ ...form, payment: p })} className={`flex-1 py-3 rounded-full font-bold text-sm border ${form.payment === p ? "bg-[#2E7D32] text-white border-[#2E7D32]" : "bg-white border-[#EAD2B4]"}`}>{p}</button>
                        ))}
                      </div>
                      <p className="text-xs text-[#8A6248] mt-2">No card needed online — pay at 716 State St.</p>
                    </fieldset>
                    {!cartLines.some((i)=>i.cat.includes("21+")) && (
                      <button type="button" onClick={()=>add("beer-lager")} className="w-full py-3 rounded-full bg-[#FFF1DE] border border-[#EAD2B4] font-bold text-sm">🍺 Pair it: add a cold lager (21+) · {money(6)}</button>
                    )}
                    {cartLines.some((i)=>i.cat.includes("21+")) && (
                      <label className="flex gap-3 items-start bg-[#FFF1DE] border border-[#EAD2B4] rounded-2xl p-4 text-sm font-semibold">
                        <input type="checkbox" checked={ageOk} onChange={(e)=>setAgeOk(e.target.checked)} className="mt-1 w-5 h-5" />
                        <span>I am 21 or older. I understand ID is checked at pickup and alcohol is not delivered. {errors.age && <span className="block text-red-700">{errors.age}</span>}</span>
                      </label>
                    )}
                    <button type="submit" disabled={placing} className="w-full py-4 rounded-full bg-[#A64B1F] text-white font-black text-lg disabled:opacity-60">
                      {placing ? "Placing order…" : `Place pickup order · ${money(total)}`}
                    </button>
                  </form>
                )}
              </>
            )}

            {view === "confirmation" && order && (
              <div className="text-center">
                <p className="text-6xl mb-3">✅</p>
                <h2 className="text-3xl font-black mb-1">Order placed!</h2>
                <p className="font-black text-[#A64B1F] text-xl mb-5">Order {order.number}</p>
                <div className="bg-white rounded-2xl border border-[#F2DFC8] p-5 text-left text-[15px] space-y-1.5">
                  {order.lines.map((l) => (<div key={l.name} className="flex justify-between"><span>{l.qty} × {l.name}</span><span>{money(l.qty * l.price)}</span></div>))}
                  <div className="flex justify-between text-[#8A6248]"><span>Tax (est.)</span><span>{money(order.tax)}</span></div>
                  <div className="flex justify-between font-black text-lg border-t border-[#F2DFC8] pt-2"><span>Total</span><span>{money(order.total)}</span></div>
                  <div className="border-t border-[#F2DFC8] pt-3 space-y-1 text-sm">
                    <p><b>Pickup:</b> {order.pickup} · 716 State St, Santa Barbara</p>
                    <p><b>Name:</b> {order.name} · {order.phone}</p>
                    <p><b>Payment:</b> {order.payment}</p>
                    {order.notes && <p><b>Notes:</b> {order.notes}</p>}
                  </div>
                </div>
                <p className="text-sm mt-4 font-semibold">
                  {order.emailSent ? "📧 Order emailed — confirmation on its way." : "📧 Email notification not sent — please call to confirm your order."}
                </p>
                <a href={TEL} className="mt-4 block w-full py-4 rounded-full bg-[#A64B1F] text-white font-black text-lg">📞 Call {PHONE} to confirm</a>
                <button onClick={() => setView("menu")} className="mt-4 px-7 py-3 rounded-full bg-white border border-[#EAD2B4] font-bold">Back to menu</button>
              </div>
            )}
            {view === "confirmation" && !order && (
              <div className="text-center py-10"><p className="font-bold mb-5">No order yet.</p>
                <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#A64B1F] text-white font-black">See menu</button></div>
            )}

            {view === "catering" && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">🎉 Catering inquiry</h2>
                  <button onClick={() => setView("menu")} className="px-4 py-2 rounded-full bg-white border border-[#EAD2B4] font-bold text-sm">← Back</button>
                </div>
                <p className="text-sm text-[#8A6248] mb-4">Family Deal 1 feeds 6–8 ($134.99) · Family Deal 2 feeds 10–12 ($174.99). Pick any date in the next 60 days.</p>
                <form onSubmit={(e) => { e.preventDefault(); submitCatering(); }} className="space-y-4">
                  <label className="block"><span className="font-bold text-sm">Your name *</span>
                    <input value={cater.name} onChange={(e) => setCater({ ...cater, name: e.target.value })} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" />
                    {errors.cname && <span className="text-sm text-red-700 font-semibold">{errors.cname}</span>}</label>
                  <label className="block"><span className="font-bold text-sm">Phone *</span>
                    <input type="tel" inputMode="tel" value={cater.phone} onChange={(e) => setCater({ ...cater, phone: e.target.value })} placeholder="(805) 555-0123" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" />
                    {errors.cphone && <span className="text-sm text-red-700 font-semibold">{errors.cphone}</span>}</label>
                  <label className="block"><span className="font-bold text-sm">Email (optional)</span>
                    <input type="email" value={cater.email} onChange={(e) => setCater({ ...cater, email: e.target.value })} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" /></label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block"><span className="font-bold text-sm">Event date *</span>
                      <input type="date" min={bounds.min} max={bounds.max} value={cater.date} onChange={(e) => setCater({ ...cater, date: e.target.value })} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none" /></label>
                    <label className="block"><span className="font-bold text-sm">Time</span>
                      <input type="time" min="10:30" max="19:45" value={cater.time} onChange={(e) => setCater({ ...cater, time: e.target.value })} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none" /></label>
                  </div>
                  {errors.cdate && <p className="text-sm text-red-700 font-semibold">{errors.cdate}</p>}
                  <label className="block"><span className="font-bold text-sm">How many guests?</span>
                    <input inputMode="numeric" value={cater.guests} onChange={(e) => setCater({ ...cater, guests: e.target.value })} placeholder="e.g. 30" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" /></label>
                  <label className="block"><span className="font-bold text-sm">Notes</span>
                    <textarea value={cater.notes} onChange={(e) => setCater({ ...cater, notes: e.target.value })} placeholder="Office lunch, pickup or delivery…" rows={2} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#EAD2B4] bg-white outline-none focus:border-[#A64B1F]" /></label>
                  <button type="submit" disabled={placing} className="w-full py-4 rounded-full bg-[#6B2A12] text-white font-black text-lg disabled:opacity-60">
                    {placing ? "Sending…" : "Send catering inquiry"}
                  </button>
                </form>
              </>
            )}

            {view === "catering-done" && (
              <div className="text-center py-6">
                <p className="text-6xl mb-3">🎉</p>
                <h2 className="text-3xl font-black mb-1">Inquiry sent!</h2>
                <p className="font-black text-[#A64B1F] text-xl mb-4">{caterNumber}</p>
                <p className="text-[#6B4A33] mb-2">{cater.date} at {cater.time}{cater.guests ? ` · ${cater.guests} guests` : ""}</p>
                <p className="text-sm font-semibold mb-6">
                  {caterEmailSent ? "📧 Inquiry emailed — we'll reply with a plan and price." : "📧 Email not sent — please call us to plan your catering."}
                </p>
                <a href={TEL} className="block w-full py-4 rounded-full bg-[#A64B1F] text-white font-black text-lg">📞 Call {PHONE}</a>
                <button onClick={() => setView("menu")} className="mt-4 px-7 py-3 rounded-full bg-white border border-[#EAD2B4] font-bold">Back to menu</button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <button type="button" onClick={() => { if (count > 0 && view === "menu") { setView("cart"); setToast(""); } else setToast(""); }}
          className="fixed left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[28rem] z-[60] px-5 py-3.5 rounded-2xl bg-[#2A1408] text-[#FFE3C2] font-bold text-sm shadow-2xl text-left active:scale-[0.99] transition"
          style={{ bottom: count > 0 && view === "menu" ? "5.5rem" : "1rem" }} role="status">
          {toast}{count > 0 && view === "menu" ? "  →" : ""}
        </button>
      )}
      {(count > 0 || order) && view === "menu" && <div aria-hidden className="h-24 bg-[#2A1408]" />}
      <footer className="bg-[#2A1408] text-[#FFE3C2]/70 border-t border-white/10">
        <div className="max-w-5xl mx-auto px-5 py-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p>Best BBQ · 716 State St, Santa Barbara, CA 93101 · {PHONE}</p>
          <p className="text-xs">Built by <a href="/local-business" className="underline hover:text-[#FFE3C2]">Prime Mind Intelligence</a></p>
        </div>
      </footer>
    </div>
  );
}
